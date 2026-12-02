/* =====================================================================
   M2 — Know Your Approvals as an NSWIIF AI conversation (spec §3, §4)
   M2-01 chat (guided questions or free description; Explain/FAQs in chat;
         Save → in-chat registration with simulated OTP)
   M2-02 / M2-03 open the same conversation
   M2-04 results: computed dashboard → 3-stage roadmap with Apply per stage
         → application options → indicative timeline (bottom)
   M2-05 save/apply → results
   The conversation and answers persist in session.kyaDraft (browser storage)
   and attach to the investor's profile on save / login. Approvals come only
   from O.data.KYA_RULES (O.engine.kya). AI is SIMULATED (rule-based).
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };
  var QS = function () { return O.data.KYA_QUESTIONS; };
  var Q = function (k) { return QS().find(function (q) { return q.key === k; }) || {}; };

  function blank() { return { answers: {}, messages: [], mode: 'welcome', step: null, uncertain: [], picks: {}, typeOther: false }; }
  function draft() { return Object.assign(blank(), O.store.get().session.kyaDraft || {}); }
  function saveDraft(fn) { O.store.update(function (s) { var d = Object.assign(blank(), s.session.kyaDraft || {}); fn(d); s.session.kyaDraft = d; }); }
  function sectorLabel(id) { return (O.data.SECTORS.find(function (s) { return s.id === id; }) || {}).label || '—'; }
  function unitFor(sector) { return { tourism: 'rooms', energy: 'MW', manufacturing: 'tonnes per day', agro: 'tonnes per day', health: 'beds', ict: 'racks' }[sector] || 'units'; }
  function investor() { var p = O.persona(), s = O.store.get(); return s.session.loggedIn && p && p.role === 'investor' ? p : null; }

  /* Human summary of each answer */
  function answerText(key, a) {
    var q = QS().find(function (x) { return x.key === key; });
    switch (key) {
      case 'investorType': case 'land': var o = (q.options || []).find(function (x) { return x.v === a[key]; }); return o ? o.label : null;
      case 'sector': return a.sector ? sectorLabel(a.sector) : null;
      case 'activity': return a.activity || null;
      case 'size': return a.investment ? O.fmt.nprShort(a.investment) + (a.capacity ? ' · ' + O.fmt.num(a.capacity) + ' ' + (a.capacityUnit || unitFor(a.sector)) : '') : null;
      case 'location': return a.province ? (a.river ? a.river + ' · ' : '') + [a.municipality, a.district, a.province].filter(Boolean).join(', ') : null;
      case 'env': case 'trade': case 'fx': case 'hydro': return (a[key] || []).length ? a[key].map(function (v) { return ((q.options || []).find(function (x) { return x.v === v; }) || {}).label; }).join(', ') : null;
      case 'staff': return a.staff != null ? O.fmt.num(a.staff) + ' staff' + (a.foreignStaff ? ', ' + a.foreignStaff + ' foreign' : ', no foreign staff') : null;
    }
    return null;
  }
  function answered(key, a) { return answerText(key, a) != null; }

  /* Free-text reader (simulated NLP): picks facts out of the description */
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

  /* ---------- Conversation steps (existing questionnaire, one at a time) ---------- */
  function num(t) { var m = String(t).replace(/,/g, '').match(/(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : null; }
  function money(t) {
    var l = String(t).toLowerCase(), n = num(l); if (n == null) return null;
    if (/crore|cr\b/.test(l)) return n * 1e7; if (/lakh/.test(l)) return n * 1e5; if (/million|mn\b/.test(l)) return n * 1e6;
    return /billion|bn|arba/.test(l) || n < 1000 ? n * 1e9 : n;
  }
  function pickOption(list, t) { var l = String(t).toLowerCase(); return list.find(function (o) { return o.v.toLowerCase() === l || o.label.toLowerCase() === l; }) || list.find(function (o) { return l.indexOf(o.label.toLowerCase().split(' ')[0]) > -1 || o.label.toLowerCase().indexOf(l) > -1; }); }
  var KEYWORDS = { investorType: { jv: /joint|jv|partner/, foreign: /foreign|100%|overseas/, domestic: /nepali|domestic|local/ } };

  var STEPS = [
    { key: 'investorType', q: 'investorType', ask: function () { return Q('investorType').title; },
      chips: function () { return Q('investorType').options.map(function (o) { return { value: o.v, label: o.label }; }); },
      parse: function (t) { var o = pickOption(Q('investorType').options, t); if (o) return o.v; var k = KEYWORDS.investorType; return k.jv.test(t.toLowerCase()) ? 'jv' : k.foreign.test(t.toLowerCase()) ? 'foreign' : k.domestic.test(t.toLowerCase()) ? 'domestic' : null; },
      apply: function (a, v) { a.investorType = v; }, done: function (a) { return !!a.investorType; } },
    { key: 'sector', q: 'sector', ask: function () { return Q('sector').title; },
      chips: function () { return O.data.SECTORS.map(function (s) { return { value: s.id, label: s.label }; }); },
      parse: function (t) { var l = t.toLowerCase(); var s = O.data.SECTORS.find(function (x) { return x.id === l || x.label.toLowerCase() === l; }) || O.data.SECTORS.find(function (x) { return x.label.toLowerCase().indexOf(l) > -1 || l.indexOf(x.id) > -1 || x.activities.some(function (y) { return l.indexOf(y.split(' ')[0].toLowerCase()) > -1; }); }); if (/hotel|resort|tour/.test(l)) return 'tourism'; if (/hydro|solar|power|energy/.test(l)) return 'energy'; return s ? s.id : null; },
      apply: function (a, v) { if (a.sector !== v) { a.activity = null; a.capacityUnit = unitFor(v); } a.sector = v; }, done: function (a) { return !!a.sector; } },
    { key: 'activity', q: 'activity', ask: function (a) { return Q('activity').title + ' (' + sectorLabel(a.sector) + ')'; },
      chips: function (a) { var s = O.data.SECTORS.find(function (x) { return x.id === a.sector; }); return (s ? s.activities : []).concat(['Other']); },
      parse: function (t, a) { var s = O.data.SECTORS.find(function (x) { return x.id === a.sector; }), l = t.toLowerCase(); var m = s && s.activities.find(function (x) { return x.toLowerCase() === l || l.indexOf(x.split(' ')[0].toLowerCase()) > -1; }); return m || (t.trim().length > 2 ? t.trim() : null); },
      apply: function (a, v) { a.activity = v; }, done: function (a) { return !!a.activity; } },
    { key: 'investment', q: 'size', ask: function () { return 'What is the total investment? You can write, for example, **7.2 billion** or **85 crore**.'; },
      chips: function () { return [{ value: '2 bn', label: 'NPR 2 bn' }, { value: '6 bn', label: 'NPR 6 bn' }, { value: '7.2 bn', label: 'NPR 7.2 bn' }, { value: '10 bn', label: 'NPR 10 bn' }]; },
      parse: function (t) { var v = money(t); return v && v > 0 ? v : null; }, apply: function (a, v) { a.investment = v; }, done: function (a) { return !!a.investment; } },
    { key: 'capacity', q: 'size', ask: function (a) { return 'What is the capacity, in **' + (a.capacityUnit || unitFor(a.sector)) + '**?'; },
      chips: function (a) { return ({ tourism: ['30', '60', '120'], energy: ['25', '120', '250'], manufacturing: ['500', '3000'] }[a.sector] || ['10', '50', '100']); },
      parse: function (t) { var v = num(t); return v != null ? v : null; }, apply: function (a, v) { a.capacity = v; a.capacityUnit = a.capacityUnit || unitFor(a.sector); }, done: function (a) { return a.capacity != null; } },
    { key: 'beds', q: 'size', when: function (a) { return a.sector === 'tourism'; }, ask: function () { return 'How many **beds** will the hotel have? (51–100 beds need an IEE; more than 100 an EIA.)'; },
      chips: function (a) { return [String((a.capacity || 50) * 2), '50', '100', '150']; },
      parse: function (t) { var v = num(t); return v != null ? v : null; }, apply: function (a, v) { a.beds = v; }, done: function (a) { return a.beds != null; } },
    { key: 'province', q: 'location', ask: function () { return 'Which **province** will the project be in?'; },
      chips: function () { return Object.keys(O.data.PROVINCES); },
      parse: function (t) { var l = t.toLowerCase(); if (/pokhara|kaski/.test(l)) return 'Gandaki'; return Object.keys(O.data.PROVINCES).find(function (p) { return l.indexOf(p.toLowerCase()) > -1 || O.data.PROVINCES[p].some(function (d) { return l.indexOf(d.toLowerCase()) > -1; }); }) || null; },
      apply: function (a, v, t) { a.province = v; var l = String(t || '').toLowerCase(); var d = O.data.PROVINCES[v].find(function (x) { return l.indexOf(x.toLowerCase()) > -1; }); if (d) a.district = d; if (/pokhara/.test(l)) { a.district = 'Kaski'; a.municipality = 'Pokhara Metropolitan City'; } },
      done: function (a) { return !!a.province; } },
    { key: 'district', q: 'location', when: function (a) { return !!a.province; }, ask: function (a) { return 'And which **district** in ' + a.province + '?'; },
      chips: function (a) { return O.data.PROVINCES[a.province] || []; },
      parse: function (t, a) { var l = t.toLowerCase(); return (O.data.PROVINCES[a.province] || []).find(function (d) { return l.indexOf(d.toLowerCase()) > -1; }) || null; },
      apply: function (a, v) { a.district = v; if (v === 'Kaski' && !a.municipality) a.municipality = 'Pokhara Metropolitan City'; }, done: function (a) { return !!a.district; } },
    /* to-be (Dec 2026): the AI site wizard — river, MW and location → forest, park, land and grid checks, answered for the investor */
    { key: 'site', q: 'location', when: function (a) { return !!(O.data.kyaHydro && O.data.kyaHydro(a) && a.district && O.data.siteCheck); },
      ask: function (a) { return '**AI site wizard.** Which **river** will the ' + O.fmt.num(a.capacity || 0) + ' MW plant use? With the location in ' + a.district + ', I will check the forest, protected-area, land, grid and DoED licence layers for you — and answer those questions myself.'; },
      done: function (a) { return !!a.site; } },
    { key: 'land', q: 'land', ask: function () { return Q('land').title; },
      chips: function () { return Q('land').options.map(function (o) { return { value: o.v, label: o.label }; }); },
      parse: function (t) { var o = pickOption(Q('land').options, t); if (o) return o.v; var l = t.toLowerCase(); return /govern/.test(l) ? 'lease_govt' : /lease|rent/.test(l) ? 'lease_private' : /own|buy/.test(l) ? 'own' : /acqui/.test(l) ? 'acquire' : null; },
      apply: function (a, v) { a.land = v; }, done: function (a) { return !!a.land; } },
    { key: 'env', q: 'env', multi: true, ask: function () { return Q('env').title; } },
    { key: 'hydro', q: 'hydro', multi: true, when: function (a) { return O.data.kyaHydro && O.data.kyaHydro(a); }, ask: function () { return Q('hydro').title; } },
    { key: 'staff', q: 'staff', ask: function () { return 'How many people will you **employ** when operating?'; },
      chips: function () { return ['50', '140', '300', '1000']; }, parse: function (t) { var v = num(t); return v != null ? v : null; },
      apply: function (a, v) { a.staff = v; }, done: function (a) { return a.staff != null; } },
    { key: 'foreignStaff', q: 'staff', ask: function () { return 'How many of them will be **foreign nationals**? (They need work permits and visas.)'; },
      chips: function () { return ['0', '4', '12']; }, parse: function (t) { if (/none|no /.test(t.toLowerCase())) return 0; var v = num(t); return v != null ? v : null; },
      apply: function (a, v) { a.foreignStaff = v; }, done: function (a) { return a.foreignStaff != null; } },
    { key: 'trade', q: 'trade', multi: true, ask: function () { return Q('trade').title; } },
    { key: 'fx', q: 'fx', multi: true, when: function (a) { return a.investorType !== 'domestic'; }, ask: function () { return Q('fx').title; } }
  ];
  /* Choice-only steps show real form controls and switch the text box off (brief §3.2).
     single: radio buttons, one answer · multi: checkboxes, all that apply (at least one; "None" is exclusive) */
  function qOpts(k) { return function () { return Q(k).options.map(function (o) { return { v: o.v, label: o.label, sub: o.sub }; }); }; }
  var CHOICE = {
    investorType: { type: 'single', options: qOpts('investorType') },
    sector: { type: 'single', options: function () { return O.sectors().map(function (x) { return { v: x.id, label: x.label }; }); } },
    activity: { type: 'single', other: true, options: function (a) { var x = O.data.SECTORS.find(function (y) { return y.id === a.sector; }); return (x ? x.activities : []).map(function (t) { return { v: t, label: t }; }).concat([{ v: '__other', label: 'Other — I will type it' }]); } },
    province: { type: 'single', options: function () { return Object.keys(O.data.PROVINCES).map(function (p) { return { v: p, label: p + ' Province', sub: O.data.PROVINCES[p].slice(0, 3).join(', ') + '…' }; }); } },
    district: { type: 'single', options: function (a) { return (O.data.PROVINCES[a.province] || []).map(function (d) { return { v: d, label: d }; }); } },
    land: { type: 'single', options: qOpts('land') },
    env: { type: 'multi', options: qOpts('env') },
    hydro: { type: 'multi', options: qOpts('hydro') },
    trade: { type: 'multi', options: qOpts('trade') },
    fx: { type: 'multi', options: qOpts('fx') },
    site: { type: 'site', options: function () { return []; } }
  };
  STEPS.forEach(function (st) { if (CHOICE[st.key]) st.choice = CHOICE[st.key]; });
  function siteHtml(a) {
    return '<form class="ai-choice ai-site" data-choice="site"><div class="ai-choice-hint">' + icon('map', 'ic-sm') + 'AI site wizard — map checks are simulated in this demo</div>' +
      '<div class="ai-site-grid"><label class="field mb-0"><span class="text-xs text-muted">River</span><input class="input" data-site-river placeholder="e.g. Lali Khola" autocomplete="off"></label>' +
      '<div><span class="text-xs text-muted">Capacity</span><div><b>' + O.fmt.num(a.capacity || 0) + ' MW</b></div></div><div><span class="text-xs text-muted">Location</span><div><b>' + esc([a.district, a.province].filter(Boolean).join(', ')) + '</b></div></div></div>' +
      '<div class="ai-choice-foot"><button type="submit" class="btn btn-primary btn-sm" data-choice-go data-site-go>' + icon('scan-search', 'ic-sm') + 'Run the site checks</button></div></form>';
  }
  function choiceHtml(st, a, picks) {
    if (st.key === 'site') return siteHtml(a);
    var c = st.choice, multi = c.type === 'multi', sel = picks || [];
    return '<form class="ai-choice' + (multi ? ' multi' : '') + '" data-choice="' + st.key + '">' +
      '<div class="ai-choice-hint">' + icon(multi ? 'list-checks' : 'circle-dot', 'ic-sm') + (multi ? 'Select <b>all that apply</b> (at least one), then Continue.' : 'Select <b>one</b> option, then Continue.') + '</div>' +
      '<div class="ai-choice-list' + (c.options(a).length > 5 ? ' c3' : '') + '">' + c.options(a).map(function (o) {
        return '<label class="ai-opt"><input type="' + (multi ? 'checkbox' : 'radio') + '" name="ch-' + st.key + '" value="' + esc(o.v) + '"' + (sel.indexOf(o.v) > -1 ? ' checked' : '') + '><span><b>' + esc(o.label) + '</b>' + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</span></label>';
      }).join('') + '</div>' +
      '<div class="ai-choice-foot"><button type="submit" class="btn btn-primary btn-sm" data-choice-go' + (sel.length ? '' : ' disabled') + '>' + icon('arrow-right', 'ic-sm') + 'Continue</button><span class="text-xs text-muted" data-choice-count>' + (multi && sel.length ? sel.length + ' selected' : '') + '</span></div></form>';
  }
  STEPS.forEach(function (st) {
    if (st.multi) st.done = function (a) { return (a[st.key] || []).length > 0; };
    if (st.choice) st.chips = function () { return []; };
  });
  function stepDef(k) { return STEPS.find(function (s) { return s.key === k; }); }
  function nextStep(a) { return STEPS.find(function (s) { return (!s.when || s.when(a)) && !s.done(a); }); }

  /* ---------- The conversation controller (persisted turn by turn) ---------- */
  function startChat(host, side, opts) {
    var ctl;
    function log(from, text) { saveDraft(function (d) { d.messages.push({ from: from, text: text }); }); }
    /* The text box is open only where typing is a valid answer */
    function syncLock() {
      var d = draft(), st = d.mode === 'guided' && d.step && stepDef(d.step);
      if (st && st.choice && !d.typeOther) ctl.lock('Please select from the options above');
      else ctl.unlock(st && d.typeOther ? 'Type what the project will do…' : d.mode === 'register' ? 'Type your answer…' : 'Type your answer or describe your project…');
    }
    function bot(text, o) { log('bot', text); var p = ctl.say(text, o); syncLock(); return p; }
    function setMode(m, step) { saveDraft(function (d) { d.mode = m; if (step !== undefined) d.step = step; }); }
    function refreshSide() { if (side) side.innerHTML = sideHtml(draft().answers); }

    function ask(st) {
      var d = draft(), a = d.answers; setMode('guided', st.key);
      return bot(st.ask(a), { chips: st.chips(a), html: st.choice ? choiceHtml(st, a, (d.picks || {})[st.key]) : '', actions: [{ value: 'explain:' + st.q, label: 'Explain', icon: 'lightbulb' }, { value: 'faqs:' + st.q, label: 'FAQs', icon: 'circle-help' }] });
    }
    function proceed() {
      refreshSide();
      saveDraft(function (d) { d.typeOther = false; });
      var st = nextStep(draft().answers);
      if (st) return ask(st);
      return finish();
    }
    /* An answer chosen in a choice form */
    function choose(st, vals) {
      var opts = st.choice.options(draft().answers), lab = function (v) { return ((opts.find(function (o) { return o.v === v; }) || {}).label) || v; };
      var said = vals.map(lab).join(', ');
      log('user', said); ctl.user(said);
      if (st.choice.type === 'multi') { saveDraft(function (x) { x.answers[st.key] = vals.slice(); if (x.picks) delete x.picks[st.key]; }); return proceed(); }
      if (vals[0] === '__other') { saveDraft(function (x) { x.typeOther = true; }); return bot('Please type what exactly the project will do.'); }
      saveDraft(function (x) { st.apply(x.answers, vals[0], vals[0]); });
      return proceed();
    }
    /* AI site wizard: simulated map checks; the forest, park, land and grid answers are filled in */
    function runSite(river) {
      var a = draft().answers, r = O.data.siteCheck(a, river);
      log('user', 'River: ' + river); ctl.user('River: ' + river);
      return O.simulate({ system: 'gis', title: 'AI site wizard', subtitle: river + ' · ' + O.fmt.num(a.capacity || 0) + ' MW · ' + a.district, steps: ['Placing the intake, headrace and powerhouse on the map…', 'Overlaying forest, community forest and protected-area layers…', 'Checking the cadastre, grid capacity and DoED licence data…'], result: 'Site checks done' }).then(function () {
        saveDraft(function (x) {
          var w = x.answers; w.site = r; w.river = river;
          if (!(w.env || []).length) w.env = ['forest', 'river'].concat(r.parkHa ? ['protected'] : []);
          if (!w.land && r.privateHa) w.land = 'acquire';
          x.picks = x.picks || {}; x.picks.hydro = ['ppa'].concat(r.cfugs ? ['cfug'] : []);
        });
        return bot('**Site checks — ' + river + ', ' + O.fmt.num(r.mw) + ' MW**\n• **Forest:** ' + r.forestHa + ' ha of forest land on the headworks, roads and camps, of which ' + r.cfHa + ' ha community forest (' + r.cfugs + ' user groups) → forest land use, tree felling and CFUG consent' +
          '\n• **Protected area:** ' + (r.parkHa ? r.parkHa + ' ha in the ' + r.park + ' → DNPWC consent' : 'none') +
          '\n• **Land:** ' + r.privateHa + ' ha of private land, about ' + r.households + ' households → land acquisition and compensation' +
          '\n• **Grid:** ' + r.grid + ' → grid connection and PPA' +
          '\n• **DoED licence data:** ' + r.licence +
          '\nI have filled in the land and environment answers for you. A few questions about the business are left.');
      }).then(proceed);
    }
    function finish() {
      var a = draft().answers, r = E().kya(a); setMode('done', null);
      var RM = E().roadmapFor(a), byTxt = RM.map(function (rm) { var n = r.items.filter(function (i) { return E().roadOf(i.svc, i.stage, a) === rm.key; }).length; return '\n• ' + rm.label + ': ' + (rm.key === 'intent' && !n ? 'handled inside the NSWIIF' : n); }).join('');
      var ags = r.items.map(function (i) { return i.agency.id; }).filter(function (v, i, x) { return x.indexOf(v) === i; }).length;
      var txt = 'Thank you. Based on your answers, your project needs **' + r.count + ' approvals** from **' + ags + ' agencies**:' + byTxt +
        '\nIndicative time: about **' + E().roadmapDays(r.items, a) + ' working days**; government fees about **' + O.fmt.nprShort(r.totalFee) + '**. ' + (r.route === 'OIBN' ? 'Your project will be handled by the **NSWIIF at Invest Nepal**.' : 'Your project will be handled by the **Department of Industry OSS**.') +
        (r.belowMinFdi ? '\n⚠ Foreign investment must be at least NPR 20 million per project.' : '');
      return bot(txt, { actions: [{ value: 'results', label: 'View my approval roadmap', icon: 'route', primary: true }, { value: 'save', label: 'Save my plan', icon: 'bookmark' }, { value: 'restart', label: 'Start again', icon: 'rotate-ccw' }] });
    }

    /* Save: logged-in investor saves directly; a guest registers in the chat (spec §3.3) */
    function save() {
      var a = draft().answers; if (!a.sector) return bot('Please answer a few questions first — at least the sector — so there is a plan to save.');
      var p = investor();
      if (p) return doSave(p, false);
      setMode('register', 'name');
      return bot('To save your plan I will create your investor profile. It takes a minute and your plan stays with you.\nWhat is your **full name**?');
    }
    function doSave(user, isNew) {
      var plan, d = draft();
      O.store.update(function (s) { var u = s.users.find(function (x) { return x.id === user.id; }); plan = E().savePlan(s, u, d.answers, { source: d.freeText ? 'free text' : 'guided', conversation: d.messages }); s.session.kyaDraft = Object.assign({}, d, { planId: plan.id, mode: 'saved' }); }, { action: 'KYA plan saved', target: user.id });
      return bot((isNew ? 'Welcome, ' + user.name.split(' ')[0] + '! Your investor profile is created. ' : '') + 'Your plan **' + plan.id + '** (' + plan.items.length + ' approvals) is saved to your Investor Workspace, together with this conversation.',
        { actions: [{ value: 'go:/M9-04', label: 'Open My Plans', icon: 'layout-dashboard', primary: true }, { value: 'results', label: 'View approval roadmap', icon: 'route' }] });
    }
    function registerStep(t) {
      var d = draft(), r = d.reg || {};
      if (d.step === 'name') { if (t.trim().length < 3) return bot('Please type your full name.'); r.name = t.trim(); saveDraft(function (x) { x.reg = r; x.step = 'unit'; }); return bot('Thanks, ' + r.name.split(' ')[0] + '. What is the **business or unit name**? (The proposed company name is fine.)'); }
      if (d.step === 'unit') { if (t.trim().length < 3) return bot('Please type the business or unit name.'); r.unit = t.trim(); saveDraft(function (x) { x.reg = r; x.step = 'mobile'; }); return bot('Your **Nepal mobile number** (10 digits — the +977 country code is added for you)? I will send a one-time password to it.'); }
      if (d.step === 'mobile') {
        if (!O.npMobile.valid(t)) return bot(O.npMobile.error + ' The +977 country code is fixed.');
        r.mobile = O.npMobile.format(t); var ex = E().findInvestorByMobile(O.store.get(), r.mobile);
        if (ex) { r.existing = ex.id; saveDraft(function (x) { x.reg = r; x.step = 'otp'; }); return bot('This number is already registered to **' + ex.name + '**. I have sent a 6-digit OTP to ' + r.mobile + ' to sign you in (demo code: **482913**). Please type it.'); }
        saveDraft(function (x) { x.reg = r; x.step = 'email'; }); return bot('And your **email address**?');
      }
      if (d.step === 'email') { if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t.trim())) return bot('Please type a valid email address.'); r.email = t.trim(); saveDraft(function (x) { x.reg = r; x.step = 'otp'; }); return bot('I have sent a 6-digit OTP to ' + r.mobile + ' and ' + r.email + ' (demo code: **482913**). Please type it.'); }
      if (d.step === 'otp') {
        if (!/^\d{6}$/.test(t.trim())) return bot('Please type the 6-digit code.');
        return O.simulate({ system: 'otp', title: 'Verifying OTP', steps: ['Checking the one-time password…', 'Verified'], result: 'Verified' }).then(function () {
          var user, isNew = false;
          O.store.update(function (s) { var res = r.existing ? { user: s.users.find(function (u) { return u.id === r.existing; }) } : E().registerInvestor(s, { name: r.name, mobile: r.mobile, email: r.email }); user = res.user; isNew = !r.existing; if (r.unit) s.session.pendingUnit = r.unit; E().login(s, user); }, { action: isNew ? 'Investor profile created (KYA save)' : 'Investor signed in (KYA save)' });
          saveDraft(function (x) { x.reg = null; });
          return doSave(user, isNew);
        });
      }
    }

    function onAction(v) {
      var a = draft().answers;
      if (v === 'guided') { log('user', 'Answer guided questions'); return proceed(); }
      if (v === 'free') { log('user', 'Describe my project'); setMode('free', null); return bot('Please describe your project in a few lines — who is investing, what you will do, where, how big, the land and staff. For example: *A Norwegian–Nepali joint venture plans a 60-room, 120-bed resort in Pokhara worth 7.2 billion on leased private land, 140 staff with 4 foreigners, importing kitchen equipment.*'); }
      if (v.indexOf('explain:') === 0) { var q = Q(v.slice(8)); return bot(q.explain || 'No explanation available.', { chips: chipsNow(), actions: [{ value: 'faqs:' + q.key, label: 'FAQs', icon: 'circle-help' }] }); }
      if (v.indexOf('faqs:') === 0) { var q2 = Q(v.slice(5)); return bot((q2.faqs || []).map(function (f) { return '**' + f[0] + '**\n' + f[1]; }).join('\n\n') || 'No FAQs yet.', { chips: chipsNow() }); }
      if (v === 'confirm') { log('user', 'Looks right'); return proceed(); }
      if (v === 'change') { log('user', 'Change something'); saveDraft(function (d) { d.answers = {}; }); return bot('No problem — let us go through it step by step.').then(proceed); }
      if (v === 'results') return O.go('/M2-04');
      if (v === 'save') { log('user', 'Save my plan'); return save(); }
      if (v === 'restart') return restart();
      if (v.indexOf('go:') === 0) return O.go(v.slice(3));
    }
    function chipsNow() { var d = draft(), st = d.step && stepDef(d.step); return st ? st.chips(d.answers) : []; }

    function onSend(t, fromChip, noLog) {
      var d = draft();
      if (!noLog) { if (!fromChip) log('user', t); else log('user', (ctl.log.lastElementChild || {}).textContent || t); }
      if (d.mode === 'register') return registerStep(t);
      if (d.mode === 'free') {
        var r = readText(t);
        saveDraft(function (x) { x.freeText = t; x.answers = Object.assign({}, x.answers, r.answers); x.uncertain = r.uncertain; x.mode = 'confirm'; });
        refreshSide();
        var a = draft().answers, list = ['investorType', 'sector', 'activity', 'size', 'location', 'land', 'env', 'staff', 'trade', 'fx'].map(function (k) { var v = answerText(k, a); return v ? '• ' + Q(k).title.replace(/\?$/, '') + ': **' + v + '**' : null; }).filter(Boolean);
        return bot('Here is what I understood from your description:\n' + list.join('\n') + (r.uncertain.length ? '\nI was not sure about: ' + r.uncertain.map(function (k) { return Q(k).title.replace(/\?$/, '').toLowerCase(); }).join(', ') + ' — I will ask about anything missing.' : ''),
          { actions: [{ value: 'confirm', label: 'Looks right — continue', icon: 'check', primary: true }, { value: 'change', label: 'Change something', icon: 'pencil' }] });
      }
      if (d.mode === 'guided' && d.step) {
        var st = stepDef(d.step);
        /* Choice-only step: typing is not an answer (the box is normally switched off) */
        if (st.choice && !d.typeOther) return bot('Please select from the options above, then press **Continue**.');
        var val = st.parse(t, d.answers);
        if (val == null) return bot('Sorry, I did not catch that. ' + st.ask(d.answers), { chips: st.chips(d.answers) });
        saveDraft(function (x) { st.apply(x.answers, val, t); });
        return proceed();
      }
      if (d.mode === 'done' || d.mode === 'saved') {
        if (/save/i.test(t)) return save();
        if (/roadmap|result|approval/i.test(t)) return O.go('/M2-04');
        return bot('Your approval plan is ready. You can view the roadmap, save the plan, or start again.', { actions: [{ value: 'results', label: 'View my approval roadmap', icon: 'route', primary: true }, { value: 'save', label: 'Save my plan', icon: 'bookmark' }, { value: 'restart', label: 'Start again', icon: 'rotate-ccw' }] });
      }
      /* welcome: typed text → treat as a description */
      saveDraft(function (x) { x.mode = 'free'; }); return onSend(t, false, true);
    }
    function welcome() {
      setMode('welcome', null);
      return bot('Namaste! I am **NSWIIF AI**, your digital assistant from Invest Nepal. I will help you identify the approvals, registrations, licences and permits required for establishing your business in Nepal.\nHow would you like to start?',
        { actions: [{ value: 'guided', label: 'Answer guided questions', icon: 'list-checks', primary: true }, { value: 'free', label: 'Describe my project in my own words', icon: 'message-square-text' }] });
    }
    function restart() { saveDraft(function (d) { var keep = d.planId; Object.assign(d, blank()); d.prevPlan = keep; }); ctl.clear(); refreshSide(); return welcome(); }

    ctl = O.ai.chat(host, { subtitle: 'Know Your Approvals', placeholder: 'Type your answer or describe your project…', onSend: onSend, onAction: onAction,
      headActions: '<button class="btn btn-secondary btn-sm" data-kya-save>' + icon('bookmark', 'ic-sm') + 'Save</button><button class="btn btn-ghost btn-sm" data-kya-restart title="Start again">' + icon('rotate-ccw', 'ic-sm') + '</button>' });
    host.addEventListener('click', function (e) {
      if (e.target.closest('[data-kya-save]')) { log('user', 'Save'); ctl.user('Save'); save(); }
      if (e.target.closest('[data-kya-restart]')) restart();
    });
    /* Choice forms: "None" is exclusive, Continue needs a selection, partial picks are saved */
    host.addEventListener('change', function (e) {
      var f = e.target.closest('.ai-choice'); if (!f || f.classList.contains('ai-site')) return;
      var boxes = O.$$('input', f);
      if (f.classList.contains('multi') && e.target.checked) boxes.forEach(function (b) { if (b !== e.target && (e.target.value === 'none' || b.value === 'none')) b.checked = false; });
      var vals = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
      O.$('[data-choice-go]', f).disabled = !vals.length;
      if (f.classList.contains('multi')) { O.$('[data-choice-count]', f).textContent = vals.length ? vals.length + ' selected' : ''; var k = f.getAttribute('data-choice'); saveDraft(function (d) { d.picks = d.picks || {}; d.picks[k] = vals; }); }
    });
    host.addEventListener('submit', function (e) {
      var f = e.target.closest('.ai-choice'); if (!f) return;
      e.preventDefault();
      var d = draft(), k = f.getAttribute('data-choice'), st = stepDef(k);
      if (f.classList.contains('done') || d.mode !== 'guided' || d.step !== k || ctl.isBusy()) return;
      if (k === 'site') { var river = (O.$('[data-site-river]', f).value || '').trim(); if (!river) { O.$('[data-site-river]', f).focus(); return; } f.classList.add('done'); O.$$('input, button', f).forEach(function (b) { b.disabled = true; }); runSite(river); return; }
      var vals = O.$$('input', f).filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
      if (!vals.length) return;
      f.classList.add('done'); O.$$('input, button', f).forEach(function (b) { b.disabled = true; });
      choose(st, vals);
    });
    /* resume a saved conversation (refresh, navigation, after login) */
    var d = draft();
    if (opts && opts.fresh) { restart(); return ctl; }
    if (d.messages.length) {
      ctl.replay(d.messages); ctl.system(icon('history', 'ic-sm') + ' Continuing where you left off');
      if (d.mode === 'guided' && d.step) {
        var cur = stepDef(d.step);
        if (cur.choice && !d.typeOther) ctl.say(cur.ask(d.answers), { instant: true, html: choiceHtml(cur, d.answers, (d.picks || {})[cur.key]), actions: [{ value: 'explain:' + cur.q, label: 'Explain', icon: 'lightbulb' }, { value: 'faqs:' + cur.q, label: 'FAQs', icon: 'circle-help' }] });
        else ctl.chips(cur.chips(d.answers));
      }
      else if (d.mode === 'done' || d.mode === 'saved') ctl.say('Your plan is ready.', { instant: true, actions: [{ value: 'results', label: 'View my approval roadmap', icon: 'route', primary: true }, { value: 'save', label: d.planId ? 'Save again as a new plan' : 'Save my plan', icon: 'bookmark' }, { value: 'restart', label: 'Start again', icon: 'rotate-ccw' }] });
      else if (d.mode === 'welcome') ctl.say('How would you like to start?', { instant: true, actions: [{ value: 'guided', label: 'Answer guided questions', icon: 'list-checks', primary: true }, { value: 'free', label: 'Describe my project in my own words', icon: 'message-square-text' }] });
      syncLock();
    } else welcome();
    return ctl;
  }

  function sideHtml(a) {
    var rows = ['investorType', 'sector', 'activity', 'size', 'location', 'land', 'env', 'staff', 'trade', 'fx'].map(function (k) { var v = answerText(k, a); return '<div class="kya-fact' + (v ? ' set' : '') + '">' + icon(v ? 'circle-check' : 'circle', 'ic-sm') + '<span><span class="text-xs text-muted">' + esc(Q(k).title.replace(/\?$/, '')) + '</span><br>' + (v ? esc(v) : '<span class="text-muted">—</span>') + '</span></div>'; }).join('');
    var n = a.sector ? E().kya(a).count : 0;
    return '<h5>' + icon('clipboard-list', 'ic-sm') + ' Your project so far</h5>' + rows + (n ? '<div class="kya-live">' + icon('sparkles', 'ic-sm') + ' <b>' + n + '</b> approvals identified so far</div>' : '');
  }

  /* ---------------- M2-01 / M2-02 / M2-03 Conversation ---------------- */
  ['M2-01', 'M2-02', 'M2-03'].forEach(function (id) {
    O.screen({
      id: id, route: '/' + id, aliases: id === 'M2-01' ? ['/kya'] : [], area: 'public', title: 'Know Your Approvals — NSWIIF AI', keep: true,
      render: function () {
        return O.shell.pageHead('Know Your Approvals', 'Chat with NSWIIF AI to find the approvals, registrations, licences and permits your project needs — in what order, how long they take and what they cost.', [{ label: 'Home', href: '#/home' }, { label: 'Know Your Approvals' }]) +
          '<div class="container kya-chat-wrap"><div data-kya-chat></div><aside class="card card-pad kya-side" data-kya-side></aside></div>';
      },
      mount: function (ctx, root) {
        if (ctx.query.sector) saveDraft(function (d) { if (!d.answers.sector) d.answers.sector = ctx.query.sector; });
        var side = O.$('[data-kya-side]', root); side.innerHTML = sideHtml(draft().answers);
        startChat(O.$('[data-kya-chat]', root), side, { fresh: ctx.query.new === '1' });
        if (ctx.query.new === '1') history.replaceState(null, '', '#/M2-01');
      }
    });
  });

  /* ---------------- Auth check for Apply (spec §4.4): OTP login or quick profile ---------------- */
  function authThen(cb) {
    var p = investor(); if (p) return cb(p);
    /* Brief 2 §5: investor name and business/unit name are captured BEFORE the OTP, so every later screen shows them */
    var m = ui.modal({ title: 'Your details, then a one-time password', body:
      '<p class="text-sm text-2">Your approval plan and selection are kept — you continue to the application right after verification. Project details come from Know Your Approvals; they are not asked again.</p>' +
      '<div class="field"><label>Investor name <span class="req">*</span></label><input class="input" data-an placeholder="Full name of the investor or authorised representative"></div>' +
      '<div class="field"><label>Business / unit name <span class="req">*</span></label><input class="input" data-au placeholder="e.g. Fewa Lakeside Resorts Pvt. Ltd. (proposed)"></div>' +
      '<div class="field"><label>Mobile number <span class="req">*</span></label>' + O.ui.mobileField('data-am', '') + '</div>' +
      '<div class="field hidden" data-aotp><label>One-time password <span class="text-xs text-muted">(demo code 482913)</span></label><input class="input" data-ao inputmode="numeric" maxlength="6"></div><div data-aerr></div>',
      foot: '<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-anext>Send OTP</button>' });
    var stage = 'details', existing = null;
    var err = function (t) { O.$('[data-aerr]', m.el).innerHTML = t ? ui.alert('bad', t) : ''; };
    O.on(m.el, 'click', '[data-anext]', function (e, b) {
      var name = O.$('[data-an]', m.el).value.trim(), unit = O.$('[data-au]', m.el).value.trim(), mob = O.$('[data-am]', m.el).value;
      if (stage === 'details') {
        if (name.length < 3) return err('Enter the investor name.');
        if (unit.length < 3) return err('Enter the business or unit name.');
        if (!O.npMobile.valid(mob)) return err(O.npMobile.error);
        err(''); existing = E().findInvestorByMobile(O.store.get(), O.npMobile.format(mob));
        O.$$('[data-an], [data-au], [data-am]', m.el).forEach(function (x) { x.readOnly = true; });
        O.$('[data-aotp]', m.el).classList.remove('hidden'); stage = 'otp'; b.textContent = existing ? 'Verify and log in' : 'Verify and create profile';
        ui.toast('OTP sent to ' + O.npMobile.format(mob), 'Demo code: 482913', 'info'); return;
      }
      if (!/^\d{6}$/.test(O.$('[data-ao]', m.el).value)) return err('Enter the 6-digit code.');
      m.close();
      O.simulate({ system: 'otp', title: 'Verifying OTP', steps: ['Checking the one-time password…', existing ? 'Retrieving your investor profile…' : 'Creating your investor profile…'], result: 'Verified' }).then(function () {
        var user;
        O.store.update(function (s) {
          user = existing ? s.users.find(function (u) { return u.id === existing.id; }) : E().registerInvestor(s, { name: name, mobile: O.npMobile.format(mob) }).user;
          s.session.pendingUnit = unit; /* names the company created from the plan */
          E().login(s, user);
        }, { action: existing ? 'Investor signed in (OTP)' : 'Investor profile created (OTP)', detail: name + ' · ' + unit });
        cb(O.persona());
      });
    });
  }

  /* Plan behind the result page: ?plan=ID, the saved draft plan, or the unsaved draft */
  function source(ctx) {
    var s = O.store.get(), d = draft();
    if (ctx.query.plan) { var p = E().plan(s, ctx.query.plan); if (p) return { answers: p.answers, plan: p }; }
    if (d.planId && !Object.keys(d.answers).length) { var p2 = E().plan(s, d.planId); if (p2) return { answers: p2.answers, plan: p2 }; }
    return { answers: d.answers, plan: d.planId ? E().plan(s, d.planId) : null };
  }

  /* ---------------- M2-04 Results: dashboard → roadmap → options → timeline ---------------- */
  O.screen({
    id: 'M2-04', route: '/M2-04', area: 'public', title: 'Your approval roadmap',
    render: function (ctx) {
      var src = source(ctx), a = src.answers, s = ctx.state;
      if (!a || !a.sector) return O.shell.pageHead('Your approval roadmap', null, [{ label: 'Home', href: '#/home' }, { label: 'Know Your Approvals', href: '#/M2-01' }, { label: 'Roadmap' }]) + '<div class="container"><div class="card">' + ui.empty({ icon: 'list-checks', title: 'Chat with NSWIIF AI first', action: '<a class="btn btn-primary" href="#/M2-01">' + icon('sparkles') + 'Start Know Your Approvals</a>' }) + '</div></div>';
      var r = E().kya(a), items = src.plan ? r.items.filter(function (i) { return src.plan.approvals.indexOf(i.svc) > -1; }) : r.items;
      /* every number below is computed from `items` (spec §4.1) */
      var ags = items.map(function (i) { return i.agency.id; }).filter(function (v, i, x) { return x.indexOf(v) === i; });
      var days = E().roadmapDays(items, a);
      var fees = items.reduce(function (n, i) { return n + i.fee; }, 0);
      var st = function (i) { return src.plan ? E().planItemStatus(s, src.plan, i) : { state: 'new' }; };
      var stateChip = function (x) { return x.state === 'done' ? ui.chip('Approved', 'ok', 'circle-check') : x.state === 'active' ? ui.chip('Applied', 'info', 'send') : ''; };
      var route = r.route === 'OIBN' ? ui.alert('ok', 'Handled by the NSWIIF at Invest Nepal', ((a.investment || 0) > 6e9 ? 'Investment of ' + O.fmt.nprShort(a.investment) + ' is above NPR 6 billion.' : 'Energy projects above 200 MW are handled by Invest Nepal.') + ' A case manager coordinates all agencies for you.', 'building-2')
        : ui.alert('info', 'Handled by the Department of Industry One Stop Service', 'Projects up to NPR 6 billion are facilitated by the DoI OSS through the same single window.', 'building');
      if (r.belowMinFdi) route += ui.alert('warn', 'Below the minimum foreign investment', 'Foreign investment must be at least NPR 20 million per project (Department of Industry).');
      var RM = E().roadmapFor(a), hydro = E().isHydro(a);
      var intentRows = function (rm) { return rm.key === 'intent' && O.data.HYDRO_INTENT ? O.data.HYDRO_INTENT.map(function (x) { return '<div class="rm-row rm-info"><div class="grow"><b>' + esc(x.name) + '</b><div class="text-xs text-muted">' + O.tierTag(x.tier) + ' ' + esc(x.how) + '</div></div>' + ui.chip('No application', 'idle') + '</div>'; }).join('') : ''; };
      var cols = RM.map(function (rm) {
        var list = items.filter(function (i) { return E().roadOf(i.svc, i.stage, a) === rm.key; }), info = intentRows(rm);
        return '<div class="rm-col"><div class="rm-head"><b>' + rm.label + '</b><span>' + rm.sub + '</span><span class="rm-count">' + list.length + '</span></div>' + info +
          (list.length ? list.map(function (i) { var x = st(i); return '<div class="rm-row"><div class="grow"><b>' + esc(i.service.name) + '</b><div class="text-xs text-muted">' + (O.tierTag && i.service.tier ? O.tierTag(i.service.tier) + ' ' : '') + esc(i.agency.name) + ' · ' + (i.service.noStd ? '<span class="t-red">no published time</span>' : i.days + ' working days') + (i.service.channel === 'offline' && !hydro ? ' · <span class="chan-off">paper office — Case Manager</span>' : '') + (i.mandatory ? '' : ' · conditional') + '</div><div class="text-xs rm-why">' + esc(i.why) + '</div></div>' + stateChip(x) + '</div>'; }).join('') : info ? '' : '<p class="text-sm text-muted">No approvals at this stage.</p>') +
          (list.length ? '<button class="btn btn-primary btn-block mt-2" data-apply="' + rm.key + '">' + icon('square-pen', 'ic-sm') + 'Apply</button>' : '') + '</div>';
      }).join('');
      return O.shell.pageHead('Your approval roadmap', esc([a.activity, [a.municipality, a.district, a.province].filter(Boolean).join(', '), src.plan ? 'Plan ' + src.plan.id : 'Not saved yet'].filter(Boolean).join(' · ')), [{ label: 'Home', href: '#/home' }, { label: 'Know Your Approvals', href: '#/M2-01' }, { label: 'Roadmap' }]) +
        '<div class="container col gap-5">' +
          '<div class="kpi-row kya-kpis">' + ui.kpi({ icon: 'list-checks', label: 'Total approvals required', value: String(items.length), sub: 'in ' + E().roadmapFor(a).length + ' stages' }) +
            ui.kpi({ icon: 'hourglass', label: 'Indicative processing time', value: days + ' days', sub: 'working days, stages in sequence' }) +
            ui.kpi({ icon: 'receipt', label: 'Estimated government fees', value: O.fmt.nprShort(fees), sub: 'some fees illustrative' }) +
            ui.kpi({ icon: 'building-2', label: 'Agencies involved', value: String(ags.length), sub: 'one application form for all' }) + '</div>' +
          route +
          '<section><h3 class="mb-2">' + icon('route') + ' Required approvals' + (hydro ? ' <span class="text-sm text-muted">— six stages of a hydropower project</span>' : '') + '</h3><div class="roadmap' + (RM.length > 3 ? ' rm6' : '') + '">' + cols + '</div></section>' +
          '<section class="card card-pad"><h3 class="mb-2">' + icon('send') + ' Start your applications</h3><p class="text-sm text-2">Choose <b>Apply</b> in a stage to pick one, several or all of its approvals. One Common Application Form covers everything you select; the rest stay in your plan for later.</p>' +
            '<div class="row row-wrap gap-2"><button class="btn btn-primary" data-apply="all">' + icon('square-pen') + 'Apply — choose approvals</button>' + (src.plan ? '' : '<button class="btn btn-secondary" data-save>' + icon('bookmark') + 'Save as my plan</button>') +
            '<button class="btn btn-secondary" data-print>' + icon('download') + 'Download PDF</button><a class="btn btn-ghost" href="#/M2-01">' + icon('message-square-text') + 'Back to the conversation</a><a class="btn btn-ghost" href="#/M2-06">' + icon('git-compare') + 'Compare scenarios</a></div></section>' +
          '<section class="card"><div class="card-head"><h3>' + icon('chart-gantt') + ' Indicative timeline</h3><span class="text-sm text-muted">Approvals within a stage run in parallel</span></div><div id="kya-gantt" style="height:' + (80 + items.length * 26) + 'px"></div></section>' +
          '<p class="text-xs text-muted">' + icon('info', 'ic-sm') + ' Indicative. The agency confirms the final list. Results come from the published rules; NSWIIF AI only helps you describe your project.</p></div>';
    },
    mount: function (ctx, root) {
      var src = source(ctx), a = src.answers; if (!a || !a.sector) return;
      var r = E().kya(a), items = src.plan ? r.items.filter(function (i) { return src.plan.approvals.indexOf(i.svc) > -1; }) : r.items;
      var P = O.charts.PALETTE, RM = E().roadmapFor(a), colors = {}, rows = [], start = 0;
      RM.forEach(function (rm, k) { colors[rm.key] = P[k % P.length]; });
      RM.forEach(function (rm) { var list = items.filter(function (i) { return E().roadOf(i.svc, i.stage, a) === rm.key; }); list.forEach(function (i) { rows.push({ name: i.service.name + ' (' + i.agency.short + ')', start: start, end: start + i.days, stage: rm.label, key: rm.key }); }); start += list.reduce(function (m, i) { return Math.max(m, i.days); }, 0); });
      rows.reverse();
      O.charts.make('#kya-gantt', { legend: { top: 0, data: RM.map(function (x) { return x.label; }) }, grid: { left: 290, right: 30, top: 30, bottom: 30 },
        tooltip: { formatter: function (p) { var d = rows[p.dataIndex]; return d ? d.name + '<br>' + d.stage + ': working day ' + d.start + ' → ' + d.end : ''; } },
        xAxis: { type: 'value', name: 'working days', nameLocation: 'end' }, yAxis: { type: 'category', data: rows.map(function (d) { return d.name; }), axisLabel: { width: 270, overflow: 'truncate' } },
        series: [{ type: 'bar', stack: 'g', itemStyle: { color: 'transparent' }, data: rows.map(function (d) { return d.start; }), tooltip: { show: false } }].concat(RM.map(function (rm) {
          return { name: rm.label, type: 'bar', stack: 'g', barWidth: 14, itemStyle: { color: colors[rm.key], borderRadius: 4 }, data: rows.map(function (d) { return d.key === rm.key ? d.end - d.start : 0; }) }; })) });
      O.on(root, 'click', '[data-print]', function () { window.print(); });
      O.on(root, 'click', '[data-save]', function () { authThen(function (u) { var plan; O.store.update(function (s) { plan = E().savePlan(s, s.users.find(function (x) { return x.id === u.id; }), a, { conversation: draft().messages }); s.session.kyaDraft = Object.assign({}, draft(), { planId: plan.id }); }, { action: 'KYA plan saved' }); ui.toast('Plan saved', plan.id + ' is in your Investor Workspace.', 'ok'); O.go('/M2-04?plan=' + plan.id); }); });
      O.on(root, 'click', '[data-apply]', function (e, el) {
        var stage = el.getAttribute('data-apply');
        authThen(function (u) {
          /* keep the recommendations: save the draft as a plan if it is not saved yet */
          var plan = src.plan;
          if (!plan) O.store.update(function (s) { plan = E().savePlan(s, s.users.find(function (x) { return x.id === u.id; }), a, { conversation: draft().messages }); s.session.kyaDraft = Object.assign({}, draft(), { planId: plan.id }); }, { action: 'KYA plan saved (Apply)' });
          chooseApprovals(plan, stage);
        });
      });
    }
  });

  /* Multiple approval selection for a stage (spec §4.5) */
  function chooseApprovals(plan, stage) {
    var s = O.store.get(), items = E().plan(s, plan.id).items.filter(function (i) { return stage === 'all' || i.road === stage; });
    var rm = E().roadmapFor(plan.answers).find(function (x) { return x.key === stage; });
    var biz = s.businesses.find(function (b) { return b.id === plan.businessId; });
    var rows = items.map(function (i) {
      var x = E().planItemStatus(s, plan, i), taken = x.state === 'done' || x.state === 'active', sv = O.service(i.svc), ag = O.agency(sv.agency), fee = E().feeNpr(sv);
      return '<label class="ap-card' + (taken ? ' taken' : '') + '"><input type="checkbox" data-sv="' + i.svc + '" data-days="' + i.days + '" data-fee="' + fee + '" data-ag="' + sv.agency + '"' + (taken ? ' disabled' : '') + '>' +
        '<span class="ap-main"><span class="row gap-2 row-wrap"><b>' + esc(sv.name) + '</b>' + (taken ? ui.chip(x.state === 'done' ? 'Approved' : 'Applied', x.state === 'done' ? 'ok' : 'info') : i.mandatory ? '<span class="tag">Required</span>' : '<span class="tag">Because of your answers</span>') + '</span>' +
        '<span class="ap-meta">' + icon('landmark', 'ic-sm') + esc(ag.name) + ' · ' + icon('clock', 'ic-sm') + i.days + ' working days · ' + icon('wallet', 'ic-sm') + (fee ? O.fmt.npr(fee) : 'No fee') + '</span>' +
        (i.why ? '<span class="ap-why">' + esc(i.why) + '</span>' : '') + '</span></label>';
    }).join('');
    var open = items.filter(function (i) { var x = E().planItemStatus(s, plan, i); return !(x.state === 'done' || x.state === 'active'); }).length;
    var m = ui.modal({ title: 'Apply — ' + (rm ? rm.label : 'choose approvals'), size: 'lg', body:
      '<div class="ap-head">' + icon('briefcase-business') + '<div class="grow"><b>' + esc(biz ? biz.name : 'Your project') + '</b><div class="text-xs text-muted">Plan ' + esc(plan.id) + (rm ? ' · ' + esc(rm.label) + ' stage' : '') + ' · ' + items.length + ' approval' + (items.length === 1 ? '' : 's') + ', ' + open + ' still to apply for</div></div></div>' +
      '<ol class="ap-steps"><li class="on">Choose approvals</li><li>Fill one Common Application Form</li><li>Pay and submit</li></ol>' +
      (open ? '<label class="check mb-2"><input type="checkbox" data-all><span><b>Select all ' + open + ' available</b> <span class="text-xs text-muted">— or tick only the ones you want to start now; the rest stay pending in your plan</span></span></label>' : ui.alert('ok', 'Nothing left to apply for at this stage', 'All approvals of this stage are applied for or approved.')) +
      '<div class="ap-list">' + rows + '</div>',
      foot: '<span class="text-sm grow" data-cnt><span class="text-muted">Nothing selected yet</span></span><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-go disabled>' + icon('square-pen', 'ic-sm') + 'Open the application form</button>' });
    function upd() {
      var c = O.$$('[data-sv]:checked', m.el), ags = {}, fee = 0, days = 0;
      c.forEach(function (x) { ags[x.getAttribute('data-ag')] = 1; fee += +x.getAttribute('data-fee'); days = Math.max(days, +x.getAttribute('data-days')); });
      var na = Object.keys(ags).length;
      O.$('[data-cnt]', m.el).innerHTML = c.length ? '<b>' + c.length + '</b> approval' + (c.length > 1 ? 's' : '') + ' · ' + na + ' agenc' + (na > 1 ? 'ies' : 'y') + ' · ' + (fee ? 'fees ' + O.fmt.npr(fee) : 'no fees') + ' · up to ' + days + ' working days' : '<span class="text-muted">Nothing selected yet</span>';
      O.$('[data-go]', m.el).disabled = !c.length;
      var all = O.$('[data-all]', m.el); if (all) all.checked = c.length === O.$$('[data-sv]:not(:disabled)', m.el).length;
    }
    O.on(m.el, 'change', '[data-all]', function (e, el) { O.$$('[data-sv]:not(:disabled)', m.el).forEach(function (c) { c.checked = el.checked; }); upd(); });
    O.on(m.el, 'change', '[data-sv]', upd);
    /* Straight into the Common Application Form for the plan's project (brief §3.3) */
    O.on(m.el, 'click', '[data-go]', function () {
      var sel = O.$$('[data-sv]:checked', m.el).map(function (c) { return c.getAttribute('data-sv'); }), d;
      m.close();
      if (!biz) { O.go('/M7-01?plan=' + plan.id + '&services=' + sel.join(',')); return; }
      O.store.update(function (st) { st.session.businessId = biz.id; d = E().newDraft(st, biz.id, sel, 'kya'); d.planId = plan.id; }, { action: 'CAF draft created', detail: sel.join(', ') });
      O.go('/M7-02/' + d.id);
    });
  }
  O.kya = { authThen: authThen, chooseApprovals: chooseApprovals, draft: draft };

  /* ---------------- M2-05 Save / share / apply → roadmap ---------------- */
  O.screen({ id: 'M2-05', route: '/M2-05', area: 'public', title: 'Save and apply', render: function () { return '<div class="container">' + ui.loading(2) + '</div>'; }, mount: function () { O.go('/M2-04'); } });
})(window.OSSC);
