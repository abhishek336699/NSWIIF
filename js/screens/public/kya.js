/* =====================================================================
   M2 — AI-based Know Your Approvals (public, works logged out)
   M2-01 start (welcome; guided or free text)   M2-02 questionnaire
   M2-03 "We understood your project as…"        M2-04 results
   M2-05 save / share / apply
   Answers live in session.kyaDraft so the visitor can sign up and
   keep them. Approvals come only from O.data.KYA_RULES.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui;
  var QS = function () { return O.data.KYA_QUESTIONS; };

  function draft() { return O.store.get().session.kyaDraft || { answers: {}, step: 0, mode: 'guided', uncertain: [] }; }
  function saveDraft(fn) { O.store.update(function (s) { var d = s.session.kyaDraft || { answers: {}, step: 0, mode: 'guided', uncertain: [] }; fn(d); s.session.kyaDraft = d; }); }
  function sectorLabel(id) { return (O.data.SECTORS.find(function (s) { return s.id === id; }) || {}).label || '—'; }
  function unitFor(sector) { return { tourism: 'rooms', energy: 'MW', manufacturing: 'tonnes per day', agro: 'tonnes per day', health: 'beds', ict: 'racks' }[sector] || 'units'; }

  /* Human summary of each answer (used in chips and "why" links) */
  function answerText(key, a) {
    var q = QS().find(function (x) { return x.key === key; });
    switch (key) {
      case 'investorType': case 'land': var o = (q.options || []).find(function (x) { return x.v === a[key]; }); return o ? o.label : null;
      case 'sector': return a.sector ? sectorLabel(a.sector) : null;
      case 'activity': return a.activity || null;
      case 'size': return a.investment ? O.fmt.nprShort(a.investment) + (a.capacity ? ' · ' + O.fmt.num(a.capacity) + ' ' + (a.capacityUnit || unitFor(a.sector)) : '') : null;
      case 'location': return a.province ? [a.municipality, a.district, a.province].filter(Boolean).join(', ') : null;
      case 'env': case 'trade': case 'fx': return (a[key] || []).length ? a[key].map(function (v) { return ((q.options || []).find(function (x) { return x.v === v; }) || {}).label; }).join(', ') : null;
      case 'staff': return a.staff != null ? O.fmt.num(a.staff) + ' staff' + (a.foreignStaff ? ', ' + a.foreignStaff + ' foreign' : ', no foreign staff') : null;
    }
    return null;
  }
  function answered(key, a) { return answerText(key, a) != null; }

  function kyaHead(title, lead, crumb) {
    return O.shell.pageHead(title, lead, [{ label: 'Home', href: '#/home' }, { label: 'Know Your Approvals', href: '#/M2-01' }].concat(crumb ? [{ label: crumb }] : []));
  }
  function disclaimer() { return '<p class="text-xs text-muted">' + icon('info', 'ic-sm') + ' Indicative. The agency confirms the final list. Results come from the published rules; the assistant only helps you describe your project.</p>'; }

  /* ---------------- M2-01 Start ---------------- */
  O.screen({
    id: 'M2-01', route: '/M2-01', aliases: ['/kya'], area: 'public', title: 'Know Your Approvals', keep: true,
    render: function (ctx) {
      var d = draft(), started = Object.keys(d.answers).length;
      return kyaHead('Know Your Approvals', 'Find out which approvals, registrations and clearances your project needs — in what order, how long they take and what they cost.') +
        '<div class="container kya-start">' +
          '<div class="kya-welcome card"><div class="kw-bot">' + icon('bot', 'ic-lg') + '</div><div>' +
            '<h3>Namaste! 🙏 I am the OSSC approvals assistant.</h3>' +
            '<p>I will ask about ten short questions about your project — who is investing, the sector, the size, the location and the land. It takes about five minutes. At the end you get your personal list of approvals, grouped by stage, with indicative time and fees.</p>' +
            '<p class="text-sm text-2 mb-0">' + icon('lightbulb', 'ic-sm') + ' Every question has an <b>Explain</b> button and <b>FAQs</b>. You can go back and change any answer. Nothing is submitted to any agency.</p></div></div>' +
          '<div class="grid grid-2 mt-5">' +
            '<div class="card card-pad kya-way"><span class="t-icon">' + icon('list-checks') + '</span><h3>Answer guided questions</h3><p class="text-2">One question at a time, with options to choose from. Best if you are new to investing in Nepal.</p>' +
              '<button class="btn btn-primary btn-lg" data-guided>' + icon('play') + (started ? 'Continue where I left off' : 'Start the questions') + '</button>' + (started ? ' <button class="btn btn-ghost" data-restart>Start again</button>' : '') + '</div>' +
            '<div class="card card-pad kya-way"><span class="t-icon">' + icon('message-square-text') + '</span><h3>Describe your project in your own words</h3><p class="text-2">Write a few lines in English or Nepali. The assistant turns them into answers that you then confirm.</p>' +
              '<textarea class="textarea" data-freetext rows="4" placeholder="e.g. We are a Norwegian–Nepali joint venture planning a 60-room hotel in Pokhara…">' + esc(d.freeText || '') + '</textarea>' +
              '<div class="row row-between mt-2"><button class="link-btn text-sm" data-example>' + icon('wand-sparkles', 'ic-sm') + 'Use an example</button><button class="btn btn-secondary" data-read>' + icon('sparkles') + 'Read my description</button></div></div>' +
          '</div>' +
          '<div class="row row-between row-wrap mt-5">' + disclaimer() + '<button class="btn btn-ghost" data-officer>' + icon('headset') + 'Talk to an officer instead</button></div>' +
        '</div>';
    },
    mount: function (ctx, root) {
      if (ctx.query.sector) saveDraft(function (d) { d.answers.sector = ctx.query.sector; });
      O.on(root, 'click', '[data-guided]', function () {
        var a = draft().answers, idx = QS().findIndex(function (q) { return !answered(q.key, a); });
        saveDraft(function (d) { d.mode = 'guided'; });
        O.go('/M2-02?q=' + Math.max(0, idx));
      });
      O.on(root, 'click', '[data-restart]', function () { saveDraft(function (d) { d.answers = {}; d.step = 0; d.uncertain = []; d.freeText = ''; }); O.go('/M2-02?q=0'); });
      O.on(root, 'click', '[data-example]', function () {
        O.$('[data-freetext]', root).value = 'We are a Norwegian–Nepali joint venture (60:40) planning a 60-room luxury hotel and resort in Pokhara, Kaski. Total investment about NPR 7.2 billion. The land will be leased. We will import kitchen, laundry and lift equipment and bring 4 foreign managers; about 140 staff in total.';
      });
      O.on(root, 'click', '[data-read]', function () {
        var text = O.$('[data-freetext]', root).value.trim();
        if (text.length < 20) { O.ui.toast('Please write a little more', 'Describe who is investing, what, where and how big.', 'warn'); return; }
        O.simulate({ system: 'agency', title: 'OSSC approvals assistant', subtitle: 'Reading your description (AI)', steps: ['Reading your description…', 'Matching to sectors and activities…', 'Preparing answers for you to confirm…'], result: 'Answers ready — please check them' })
          .then(function () {
            var r = readText(text);
            saveDraft(function (d) { d.freeText = text; d.mode = 'text'; d.answers = r.answers; d.uncertain = r.uncertain; });
            O.go('/M2-03');
          });
      });
      O.on(root, 'click', '[data-officer]', function () { O.ui.toast('Request sent', 'An OSSC officer will contact you within one working day.', 'ok'); });
    }
  });

  /* Simulated "AI" reading of free text: keyword extraction, never guesses silently */
  function readText(t) {
    var l = t.toLowerCase(), a = {}, unc = [];
    if (/joint venture|jv|partner|nepali.*(norwegian|indian|chinese)|(norwegian|indian|chinese).*nepali/.test(l)) a.investorType = 'jv';
    else if (/foreign|norw|india|china|usa|uk |british|singapore/.test(l)) a.investorType = 'foreign';
    else if (/nepali|domestic/.test(l)) a.investorType = 'domestic';
    var sec = O.data.SECTORS.find(function (s) { return l.indexOf(s.id) > -1 || s.activities.some(function (x) { return l.indexOf(x.split(' ')[0].toLowerCase()) > -1; }); });
    if (/hotel|resort|होटल/.test(l)) { a.sector = 'tourism'; a.activity = 'Hotel or resort'; }
    else if (/hydro|solar|power|mw/.test(l)) { a.sector = 'energy'; a.activity = /solar/.test(l) ? 'Solar farm' : 'Hydropower (run-of-river)'; }
    else if (sec) { a.sector = sec.id; a.activity = sec.activities[0]; }
    var bn = l.match(/(\d+(?:\.\d+)?)\s*(billion|bn|arba)/), cr = l.match(/(\d+(?:\.\d+)?)\s*(crore|cr)/);
    if (bn) a.investment = parseFloat(bn[1]) * 1e9; else if (cr) a.investment = parseFloat(cr[1]) * 1e7;
    var cap = l.match(/(\d+)[\s-]*(room|rooms|mw|tonnes|beds)/);
    if (cap) { a.capacity = +cap[1]; a.capacityUnit = /room/.test(cap[2]) ? 'rooms' : /mw/.test(cap[2]) ? 'MW' : /bed/.test(cap[2]) ? 'beds' : 'tonnes per day'; }
    Object.keys(O.data.PROVINCES).forEach(function (p) { O.data.PROVINCES[p].forEach(function (dct) { if (l.indexOf(dct.toLowerCase()) > -1) { a.province = p; a.district = dct; } }); });
    if (/pokhara/.test(l)) { a.province = 'Gandaki'; a.district = 'Kaski'; a.municipality = 'Pokhara Metropolitan City'; }
    if (/lease/.test(l)) { a.land = /government|govt/.test(l) ? 'lease_govt' : 'lease_private'; if (!/government|private/.test(l)) unc.push('land'); }
    else if (/own|buy|bought/.test(l)) a.land = 'own';
    a.env = /forest/.test(l) ? ['forest'] : /river|lake/.test(l) ? ['river'] : ['none'];
    if (!/forest|river|lake|protected|park/.test(l)) unc.push('env');
    var staff = l.match(/(\d+)\s*(staff|employees|people|jobs)/), fstaff = l.match(/(\d+)\s*foreign/);
    if (staff) a.staff = +staff[1]; if (fstaff) a.foreignStaff = +fstaff[1]; else if (staff) a.foreignStaff = 0;
    a.trade = /import/.test(l) ? ['import'] : ['none'];
    a.fx = /loan/.test(l) ? ['loan'] : /repatriat|profit/.test(l) ? ['repat'] : ['none'];
    if (!/loan|repatriat|profit/.test(l)) unc.push('fx');
    return { answers: a, uncertain: unc };
  }

  /* ---------------- M2-02 Questionnaire ---------------- */
  O.screen({
    id: 'M2-02', route: '/M2-02', area: 'public', title: 'Know Your Approvals — questions', keep: true,
    render: function (ctx) {
      var i = Math.min(QS().length - 1, Math.max(0, +(ctx.query.q || 0)));
      var q = QS()[i], d = draft(), a = d.answers;
      var steps = QS().map(function (x, j) { return { label: x.title.replace(/\?$/, ''), state: j === i ? 'current' : answered(x.key, a) ? 'done' : '', href: '#/M2-02?q=' + j }; });
      return kyaHead('Know Your Approvals', null, 'Question ' + (i + 1) + ' of ' + QS().length) +
        '<div class="container grid kya-grid">' +
          '<aside class="card card-pad kya-steps"><div class="row row-between mb-2"><b>Your project</b><span class="text-sm text-muted">' + QS().filter(function (x) { return answered(x.key, a); }).length + '/' + QS().length + '</span></div>' +
            '<div class="progress mb-4"><span style="width:' + Math.round((i / QS().length) * 100) + '%"></span></div>' + ui.stepper(steps) + '</aside>' +
          '<section class="card kya-q">' +
            '<div class="kq-head"><span class="kw-bot sm">' + icon('bot') + '</span><div><span class="text-sm text-muted">Question ' + (i + 1) + ' of ' + QS().length + '</span><h2>' + esc(q.title) + '</h2></div></div>' +
            '<div class="kq-body">' + questionBody(q, a) + '</div>' +
            '<div class="kq-help">' +
              '<button class="btn btn-secondary btn-sm" data-toggle="explain">' + icon('lightbulb', 'ic-sm') + 'Explain</button>' +
              '<button class="btn btn-secondary btn-sm" data-toggle="faqs">' + icon('circle-help', 'ic-sm') + 'FAQs (' + (q.faqs || []).length + ')</button>' +
              '<button class="btn btn-ghost btn-sm" data-officer>' + icon('headset', 'ic-sm') + 'Talk to an officer</button></div>' +
            '<div class="kq-panel hidden" data-panel="explain"><b>' + icon('lightbulb', 'ic-sm') + ' Why we ask this</b><p class="mb-0">' + esc(q.explain) + '</p></div>' +
            '<div class="kq-panel hidden" data-panel="faqs">' + (q.faqs || []).map(function (f) { return '<details class="acc"><summary>' + esc(f[0]) + icon('chevron-down') + '</summary><div class="acc-body">' + esc(f[1]) + '</div></details>'; }).join('') + '</div>' +
            '<div class="kq-foot"><button class="btn btn-ghost" data-nav="' + (i - 1) + '"' + (i === 0 ? ' disabled' : '') + '>' + icon('arrow-left') + 'Back</button>' +
              '<span class="row gap-2"><button class="btn btn-ghost" data-skip>Skip</button><button class="btn btn-primary" data-next>' + (i === QS().length - 1 ? 'See summary' : 'Continue') + icon('arrow-right') + '</button></span></div>' +
          '</section>' +
          '<aside class="col gap-4 kya-side"><div class="help-panel"><h5>' + icon('route') + ' So far</h5><div class="col gap-2 text-sm">' +
            QS().filter(function (x) { return answered(x.key, a); }).map(function (x) { return '<span>' + icon('check', 'ic-sm') + ' ' + esc(answerText(x.key, a)) + '</span>'; }).join('') +
            (Object.keys(a).length ? '' : '<span class="text-muted">Your answers will appear here.</span>') + '</div></div>' +
            (O.persona() ? '' : '<div class="card card-pad text-sm"><b>' + icon('save', 'ic-sm') + ' Your answers are kept on this device.</b> Sign up at the end to save the plan to your account.</div>') + '</aside>' +
        '</div>';
    },
    mount: function (ctx, root) {
      var i = Math.min(QS().length - 1, Math.max(0, +(ctx.query.q || 0))), q = QS()[i];
      function next() { O.go(i === QS().length - 1 ? '/M2-03' : '/M2-02?q=' + (i + 1)); }
      O.on(root, 'click', '[data-toggle]', function (e, el) { O.$('[data-panel="' + el.getAttribute('data-toggle') + '"]', root).classList.toggle('hidden'); el.classList.toggle('btn-primary'); });
      O.on(root, 'click', '[data-nav]', function (e, el) { O.go('/M2-02?q=' + el.getAttribute('data-nav')); });
      O.on(root, 'click', '[data-skip]', next);
      O.on(root, 'click', '[data-officer]', function () { O.ui.toast('Request sent', 'An OSSC officer will contact you within one working day.', 'ok'); });
      /* single choice → save and move on */
      O.on(root, 'click', '[data-opt]', function (e, el) {
        var v = el.getAttribute('data-opt'), key = el.getAttribute('data-key');
        if (q.type === 'multi') {
          saveDraft(function (d) {
            var cur = (d.answers[key] || []).filter(function (x) { return x !== 'none'; });
            if (v === 'none') cur = ['none']; else cur = cur.indexOf(v) > -1 ? cur.filter(function (x) { return x !== v; }) : cur.concat([v]);
            d.answers[key] = cur; d.uncertain = (d.uncertain || []).filter(function (u) { return u !== key; });
          });
          O.router.refresh(); return;
        }
        saveDraft(function (d) {
          d.answers[key] = v;
          if (key === 'sector') { d.answers.activity = null; d.answers.capacityUnit = unitFor(v); }
          d.uncertain = (d.uncertain || []).filter(function (u) { return u !== key; });
        });
        O.$$('[data-opt]', root).forEach(function (b) { b.classList.toggle('selected', b === el); });
        setTimeout(next, 220);
      });
      /* inputs → save on change */
      O.$$('[data-in]', root).forEach(function (el) {
        el.addEventListener('change', function () {
          var k = el.getAttribute('data-in'), v = el.value;
          saveDraft(function (d) {
            if (k === 'investment') d.answers.investment = parseFloat(v) * 1e9 || null;
            else if (k === 'capacity' || k === 'beds' || k === 'staff' || k === 'foreignStaff') d.answers[k] = v === '' ? null : +v;
            else d.answers[k] = v;
            if (k === 'province') d.answers.district = O.data.PROVINCES[v][0];
          });
          if (k === 'province') O.router.refresh();
        });
      });
      O.on(root, 'click', '[data-inv]', function (e, el) { O.$('[data-in=investment]', root).value = el.getAttribute('data-inv'); O.$('[data-in=investment]', root).dispatchEvent(new Event('change')); });
      O.on(root, 'click', '[data-next]', function () { next(); });
      /* map picker for location */
      var mapEl = O.$('#kya-map', root);
      if (mapEl) {
        var cur = draft().answers.province;
        var c = O.charts.make(mapEl, { tooltip: { formatter: '{b}' }, series: [{ type: 'map', map: 'nepal', selectedMode: 'single', label: { show: true, fontSize: 10 }, itemStyle: { areaColor: '#e6eefa', borderColor: '#fff' },
          emphasis: { itemStyle: { areaColor: '#7fb2f0' } }, select: { itemStyle: { areaColor: '#264f8b' }, label: { color: '#fff' } },
          data: Object.keys(O.data.PROVINCES).map(function (p) { return { name: p, selected: p === cur }; }) }] });
        if (c) c.on('click', function (p) { var sel = O.$('[data-in=province]', root); sel.value = p.name; sel.dispatchEvent(new Event('change')); });
      }
    }
  });

  function opt(key, o, sel) {
    return '<button class="option' + (sel ? ' selected' : '') + '" data-opt="' + esc(o.v) + '" data-key="' + key + '">' + (o.icon ? icon(o.icon) : '') + '<span><span class="o-title">' + esc(o.label) + '</span>' + (o.sub ? '<span class="o-sub">' + esc(o.sub) + '</span>' : '') + '</span></button>';
  }

  function questionBody(q, a) {
    switch (q.type) {
      case 'options': return '<div class="option-grid">' + q.options.map(function (o) { return opt(q.key, o, a[q.key] === o.v); }).join('') + '</div>';
      case 'multi': return '<p class="text-sm text-muted">Choose all that apply.</p><div class="option-grid">' + q.options.map(function (o) { return opt(q.key, o, (a[q.key] || []).indexOf(o.v) > -1); }).join('') + '</div>';
      case 'sector': return '<div class="option-grid">' + O.data.SECTORS.map(function (s) { return opt('sector', { v: s.id, label: s.label, sub: s.activities.slice(0, 2).join(', '), icon: s.icon }, a.sector === s.id); }).join('') + '</div>';
      case 'activity':
        if (!a.sector) return ui.alert('info', 'Choose a sector first', 'Go back one question to pick your sector.');
        var sec = O.data.SECTORS.find(function (s) { return s.id === a.sector; });
        return '<p class="text-sm text-muted">' + esc(sec.label) + '</p><div class="option-grid">' + sec.activities.concat(['Other']).map(function (x) { return opt('activity', { v: x, label: x }, a.activity === x); }).join('') + '</div>';
      case 'size':
        return '<div class="grid grid-2"><div class="field"><label>Total investment</label><div class="input-group"><input class="input" type="number" step="0.1" min="0" data-in="investment" value="' + (a.investment ? +(a.investment / 1e9).toFixed(2) : '') + '" placeholder="e.g. 7.2"><span class="addon">NPR billion</span></div>' +
          '<div class="row row-wrap gap-2 mt-2">' + ['0.5', '2', '6', '7.2', '10'].map(function (v) { return '<button class="chip chip-outline" data-inv="' + v + '">NPR ' + v + ' bn</button>'; }).join('') + '</div>' +
          '<span class="help">Above NPR 6 billion (or energy above 200 MW) → OIBN One Stop Service Centre. Below → Department of Industry OSS.</span></div>' +
          '<div class="field"><label>Capacity</label><div class="input-group"><input class="input" type="number" min="0" data-in="capacity" value="' + (a.capacity || '') + '" placeholder="e.g. 60"><span class="addon">' + esc(a.capacityUnit || unitFor(a.sector)) + '</span></div><span class="help">Rooms for hotels, MW for power, tonnes per day for factories.</span></div>' +
          (a.sector === 'tourism' ? '<div class="field"><label>Number of beds</label><div class="input-group"><input class="input" type="number" min="0" data-in="beds" value="' + (a.beds || '') + '" placeholder="e.g. 120"><span class="addon">beds</span></div><span class="help">51–100 beds → IEE; more than 100 beds → EIA (Environment Protection Rules 2077).</span></div>' : '') + '</div>';
      case 'location':
        var prov = a.province || '';
        return '<div class="grid" style="grid-template-columns:1fr 1.2fr;gap:20px"><div>' +
          '<div class="field"><label>Province</label><select class="select" data-in="province"><option value="">Choose…</option>' + Object.keys(O.data.PROVINCES).map(function (p) { return '<option' + (p === prov ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>District</label><select class="select" data-in="district"' + (prov ? '' : ' disabled') + '>' + (prov ? O.data.PROVINCES[prov].map(function (d) { return '<option' + (d === a.district ? ' selected' : '') + '>' + d + '</option>'; }).join('') : '<option>Choose a province first</option>') + '</select></div>' +
          '<div class="field"><label>Municipality (optional)</label><input class="input" data-in="municipality" value="' + esc(a.municipality || '') + '" placeholder="e.g. Pokhara Metropolitan City"></div></div>' +
          '<div><div class="text-sm text-muted mb-2">' + icon('map-pin', 'ic-sm') + ' Or click your province on the map</div><div id="kya-map" style="height:220px"></div></div></div>';
      case 'staff':
        return '<div class="grid grid-2"><div class="field"><label>Total staff when operating</label><input class="input" type="number" min="0" data-in="staff" value="' + (a.staff != null ? a.staff : '') + '" placeholder="e.g. 140"></div>' +
          '<div class="field"><label>Of whom foreign nationals</label><input class="input" type="number" min="0" data-in="foreignStaff" value="' + (a.foreignStaff != null ? a.foreignStaff : '') + '" placeholder="e.g. 4"><span class="help">Each foreign employee needs a work permit and a visa.</span></div></div>';
    }
    return '';
  }

  /* ---------------- M2-03 We understood your project as… ---------------- */
  O.screen({
    id: 'M2-03', route: '/M2-03', area: 'public', title: 'We understood your project as…',
    render: function () {
      var d = draft(), a = d.answers, unc = d.uncertain || [];
      var missing = QS().filter(function (q) { return !answered(q.key, a); });
      var chips = QS().map(function (q, i) {
        var txt = answerText(q.key, a), u = unc.indexOf(q.key) > -1;
        return '<a class="kya-chip' + (u ? ' unsure' : '') + (txt ? '' : ' empty') + '" href="#/M2-02?q=' + i + '"><span class="kc-q">' + esc(q.title.replace(/\?$/, '')) + '</span><span class="kc-a">' + (txt ? esc(txt) : 'Not answered') + '</span>' +
          (u ? '<span class="kc-flag">' + icon('circle-help', 'ic-sm') + 'Please check</span>' : '') + '<span class="kc-edit">' + icon('pencil', 'ic-sm') + '</span></a>';
      }).join('');
      var follow = unc.indexOf('land') > -1 ? '<div class="card card-pad mt-4" style="border-left:4px solid var(--accent)"><b>' + icon('bot', 'ic-sm') + ' One quick follow-up</b><p class="text-2">You said the land will be leased. Is it <b>private land</b> or <b>government land</b>? This changes the time a lot (about 15 vs 60–270 working days).</p>' +
        '<div class="row gap-2"><button class="btn btn-secondary btn-sm" data-land="lease_private">Private land</button><button class="btn btn-secondary btn-sm" data-land="lease_govt">Government land</button></div></div>' : '';
      return kyaHead('We understood your project as…', 'Check the answers below. Click any card to change it. Cards marked "Please check" are ones the assistant was not sure about.', 'Summary') +
        '<div class="container"><div class="kya-chips">' + chips + '</div>' + follow +
        (missing.length ? '<div class="mt-4">' + ui.alert('warn', missing.length + ' question(s) not answered', 'You can still see results, but they may be less complete.') + '</div>' : '') +
        '<div class="row row-between mt-5">' + disclaimer() + '<a class="btn btn-primary btn-lg" href="#/M2-04">' + icon('list-checks') + 'See my approvals</a></div></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-land]', function (e, el) { saveDraft(function (d) { d.answers.land = el.getAttribute('data-land'); d.uncertain = d.uncertain.filter(function (u) { return u !== 'land'; }); }); });
    }
  });

  /* ---------------- M2-04 Results ---------------- */
  O.screen({
    id: 'M2-04', route: '/M2-04', area: 'public', title: 'Your approvals',
    render: function () {
      var a = draft().answers;
      if (!a.sector) return kyaHead('Your approvals', null, 'Results') + '<div class="container"><div class="card">' + ui.empty({ icon: 'list-checks', title: 'Answer a few questions first', action: '<a class="btn btn-primary" href="#/M2-01">Start Know Your Approvals</a>' }) + '</div></div>';
      var r = O.engine.kya(a);
      var qIndex = function (key) { return QS().findIndex(function (q) { return q.key === key; }); };
      var route = r.route === 'OIBN'
        ? ui.alert('ok', 'Handled by the OIBN One Stop Service Centre', ((a.investment || 0) > 6e9 ? 'Your investment of ' + O.fmt.nprShort(a.investment) + ' is above NPR 6 billion.' : 'Energy projects above 200 MW are handled by OIBN.') + ' A case manager at OIBN will coordinate all agencies for you.', 'building-2')
        : ui.alert('info', 'Handled by the Department of Industry One Stop Service', 'Projects up to NPR 6 billion are facilitated by the DoI OSS. The same single window, account and application form apply.', 'building');
      if (r.belowMinFdi) route += ui.alert('warn', 'Below the minimum foreign investment', 'Foreign investment must be at least NPR 20 million per project (Department of Industry). Increase the amount or change the investor type.');
      var stagesHtml = r.stages.map(function (st, si) {
        return '<div class="kya-stage"><div class="ks-head"><span class="ks-num">' + (si + 1) + '</span><h3>' + esc(st.label) + '</h3><span class="text-sm text-muted">' + st.items.length + ' approval' + (st.items.length > 1 ? 's' : '') + ' · up to ' + st.days + ' working days (run in parallel)</span></div>' +
          '<div class="grid grid-2">' + st.items.map(function (it) {
            var s = it.service;
            return '<div class="card kya-res"><div class="row row-between" style="align-items:flex-start"><div><b class="kr-title">' + esc(s.name) + '</b><div class="text-sm text-2">' + icon('landmark', 'ic-sm') + ' ' + esc(it.agency.name) + '</div></div>' +
              (it.mandatory ? '<span class="tag">Mandatory</span>' : '<span class="tag tag-sim">Conditional</span>') + '</div>' +
              '<div class="kr-why">' + icon('sparkles', 'ic-sm') + '<span>' + esc(it.why) + ' <a href="#/M2-02?q=' + qIndex(it.trigger) + '" class="text-xs">Your answer: ' + esc(answerText(it.trigger, a) || '—') + '</a></span></div>' +
              '<div class="row row-wrap gap-2"><span class="chip chip-info">' + icon('clock', 'ic-sm') + it.days + ' working days</span><span class="chip chip-outline">' + icon('receipt', 'ic-sm') + (s.fee == null ? 'Fee TBC' : it.fee ? 'NPR ' + O.fmt.num(it.fee) : 'No fee') + '</span>' +
              (s.docs.length ? '<span class="chip chip-outline">' + icon('files', 'ic-sm') + s.docs.length + ' documents</span>' : '') +
              (it.depends.length ? '<span class="chip chip-outline" title="Starts after">' + icon('git-branch', 'ic-sm') + 'After ' + it.depends.map(function (x) { return O.agency(O.service(x).agency).short; }).join(', ') + '</span>' : '') + '</div>' +
              '<a class="text-sm" href="#/M1-04/' + s.id + '">Service details ' + icon('arrow-right', 'ic-sm') + '</a></div>';
          }).join('') + '</div></div>';
      }).join('');
      return kyaHead('Your approvals', esc(answerText('activity', a) || '') + ' · ' + esc(answerText('location', a) || '') + ' · ' + esc(answerText('investorType', a) || ''), 'Results') +
        '<div class="container col gap-5">' +
          '<div class="grid grid-4">' + ui.kpi({ icon: 'list-checks', label: 'Approvals needed', value: String(r.count), sub: r.stages.length + ' stages' }) +
            ui.kpi({ icon: 'hourglass', label: 'Indicative total time', value: r.totalDays + ' days', sub: '≈ ' + Math.round(r.totalDays / 21) + ' months of working days' }) +
            ui.kpi({ icon: 'receipt', label: 'Indicative government fees', value: O.fmt.nprShort(r.totalFee), sub: 'Some fees still to be confirmed' }) +
            ui.kpi({ icon: 'building-2', label: 'Agencies involved', value: String(r.items.map(function (i) { return i.agency.id; }).filter(function (v, i, arr) { return arr.indexOf(v) === i; }).length), sub: 'One application form for all' }) + '</div>' +
          route +
          '<div class="card"><div class="card-head"><h3>' + icon('chart-gantt') + ' Indicative timeline</h3><span class="text-sm text-muted">Approvals within a stage run in parallel</span></div><div id="kya-gantt" style="height:' + (80 + r.items.length * 26) + 'px"></div></div>' +
          '<div class="kya-actions card card-pad">' +
            '<button class="btn btn-primary" data-apply>' + icon('square-pen') + 'Start applying</button>' +
            '<button class="btn btn-secondary" data-save>' + icon('bookmark') + 'Save as my plan</button>' +
            '<button class="btn btn-secondary" data-print>' + icon('download') + 'Download PDF</button>' + '<a class="btn btn-ghost" href="#/M2-06">' + icon('git-compare') + 'Compare scenarios</a>' +
            '<button class="btn btn-secondary" data-share>' + icon('link') + 'Share link</button>' +
            '<a class="btn btn-ghost" href="#/M2-03">' + icon('pencil') + 'Change answers</a>' +
            '<a class="btn btn-ghost" href="#/M2-06">' + icon('git-compare') + 'Compare scenarios</a></div>' +
          stagesHtml + disclaimer() + '</div>';
    },
    mount: function (ctx, root) {
      var a = draft().answers; if (!a.sector) return;
      var r = O.engine.kya(a), rows = [], start = 0;
      r.stages.forEach(function (st) { st.items.forEach(function (it) { rows.push({ name: it.service.name + ' (' + it.agency.short + ')', start: start, end: start + it.days, stage: st.label }); }); start += st.days; });
      rows.reverse();
      var P = O.charts.PALETTE, stageColor = { 'Set up': P[0], 'Before construction': P[1], 'Construction': P[2], 'Operation': P[3] };
      O.charts.make('#kya-gantt', {
        grid: { left: 290, right: 30, top: 10, bottom: 30 },
        tooltip: { formatter: function (p) { var d = rows[p.dataIndex]; return d.name + '<br>' + d.stage + ': working day ' + d.start + ' → ' + d.end; } },
        xAxis: { type: 'value', name: 'working days', nameLocation: 'end', nameTextStyle: { color: '#8a919e' } },
        yAxis: { type: 'category', data: rows.map(function (d) { return d.name; }), axisLabel: { width: 270, overflow: 'truncate' } },
        series: [{ type: 'bar', stack: 'g', itemStyle: { color: 'transparent' }, data: rows.map(function (d) { return d.start; }), tooltip: { show: false } },
          { type: 'bar', stack: 'g', barWidth: 14, data: rows.map(function (d) { return { value: d.end - d.start, itemStyle: { color: stageColor[d.stage], borderRadius: 4 } }; }) }]
      });
      O.on(root, 'click', '[data-print]', function () { window.print(); });
      O.on(root, 'click', '[data-share]', function () {
        var url = location.href.split('#')[0] + '#/M2-04';
        try { navigator.clipboard.writeText(url); } catch (e) { /* ignore */ }
        O.ui.toast('Link copied', 'Anyone with the link can see this list (demo).', 'ok');
      });
      O.on(root, 'click', '[data-save]', function () { O.go('/M2-05?do=save'); });
      O.on(root, 'click', '[data-apply]', function () { O.go('/M2-05?do=apply'); });
    }
  });

  /* ---------------- M2-05 Save, share, apply ---------------- */
  O.screen({
    id: 'M2-05', route: '/M2-05', area: 'public', title: 'Save and apply', keep: true,
    render: function (ctx) {
      var p = O.persona(), s = O.store.get();
      var a = draft().answers;
      if (!a.sector) return '<div class="container">' + ui.empty({ icon: 'list-checks', title: 'No plan yet', action: '<a class="btn btn-primary" href="#/M2-01">Start</a>' }) + '</div>';
      if (!s.session.loggedIn || !p || p.role !== 'investor') {
        return kyaHead('Save your plan', null, 'Save') + '<div class="container"><div class="card card-pad" style="max-width:720px;margin:0 auto;text-align:center">' +
          '<span class="t-icon" style="width:56px;height:56px;border-radius:14px;background:var(--blue-100);color:var(--blue-700);display:inline-flex;align-items:center;justify-content:center">' + icon('bookmark', 'ic-lg') + '</span>' +
          '<h3 class="mt-4">Create a free account to keep your plan</h3><p class="text-2">Your plan becomes the checklist on your dashboard. You can then apply for several approvals with one form and one payment.</p>' +
          '<div class="row gap-2" style="justify-content:center"><a class="btn btn-primary btn-lg" href="#/M4-01?next=' + encodeURIComponent('/M2-05?do=' + (ctx.query.do || 'save')) + '">' + icon('user-plus') + 'Sign up</a>' +
          '<a class="btn btn-secondary btn-lg" href="#/M4-05?next=' + encodeURIComponent('/M2-05?do=' + (ctx.query.do || 'save')) + '">' + icon('log-in') + 'I have an account</a></div></div></div>';
      }
      return '<div class="container"><div class="card card-pad" style="max-width:720px;margin:40px auto;text-align:center">' + ui.loading(3) + '</div></div>';
    },
    mount: function (ctx) {
      var p = O.persona(), s = O.store.get();
      if (!s.session.loggedIn || !p || p.role !== 'investor' || !draft().answers.sector) return;
      var plan;
      O.store.update(function (st) { plan = O.engine.savePlan(st, p, draft().answers); }, { action: 'KYA plan saved', target: p.id });
      if (ctx.query.do === 'apply') {
        var bundle = plan.items.filter(function (i) { return i.stage === 'setup' && i.depends.every(function (d) { return d === 'OCR-REG'; }); }).map(function (i) { return i.svc; });
        O.go('/M7-01?plan=1&services=' + bundle.join(','));
      } else {
        O.ui.toast('Plan saved', 'Your ' + plan.items.length + '-approval plan is now on your dashboard.', 'ok');
        O.go('/M9-04');
      }
    }
  });
})(window.OSSC);
