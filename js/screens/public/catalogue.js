/* =====================================================================
   Public information screens (bilingual shell; content mostly English):
   - Search results (/search)                     journey A step 1
   - M1-02 Sector pages                           journey A step 1
   - M1-03 Service catalogue (filters, time and fee chips)
   - M1-04 Service detail page with "Apply"
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, t = function (k, e) { return O.t(k, e); };

  /* Sector page content. Facts from the IBN Master Manual (priority sectors, incentives);
     overviews and opportunities are placeholders until Invest Nepal supplies text (content register: sector-content). */
  /* Income-tax incentives by sector — Industrial Enterprises Act 2076 s.24 (official text) */
  var IEA_INC = {
    tourism: ['Tourism investment above NPR 2 billion: 100% income-tax exemption for 5 years, then 50% for 3 years (s.24(2)(k))'],
    energy: ['Hydropower (operating by Chaitra 2080), solar, wind and biomass: 100% for 10 years, then 50% for 5 years (s.24(2)(i))'],
    manufacturing: ['20% off the income-tax rate, plus 5% on export income (s.24(2)(a))', 'Above NPR 1 billion with 500+ jobs: 100% for 5 years, then 50% for 3 (s.24(2)(h))', 'Less developed regions: 90 / 80 / 70% off for 10 years (s.24(2)(c))'],
    agro: ['Tea, dairy and textile industries: 50% off the income-tax rate (s.24(2)(e))', 'Less developed regions: 90 / 80 / 70% off for 10 years (s.24(2)(c))'],
    ict: ['Software, data processing and digital mapping in IT parks: 50% exemption (s.24(2)(l))', 'IT industries with 300+ / 1,200+ Nepali staff: 15% / 25% (s.24(2)(m))'],
    transport: ['Infrastructure industries (roads, bridges, tunnels, ropeways, railways, airports): 40% off the income-tax rate (s.24(2)(b))'],
    urban: ['Infrastructure industries: 40% off the income-tax rate (s.24(2)(b))'],
    mining: ['Mines (except limestone), petroleum and natural gas starting by Chaitra 2080: 100% for 7 years, then 50% for 3 (s.24(2)(j))'],
    sez: ['Industries in special economic zones: concessions under the Special Economic Zone Act 2073'],
    health: ['Employment-based concession: 15% (300+ staff) or 25% (1,200+) (s.24(2)(m))']
  };
  var SECTOR_TEXT = {
    tourism: { overview: 'Tourism is one of Nepal\'s priority sectors in the IBN Master Manual, covering hotels and resorts, cable cars, adventure and heritage tourism. Large hotel and resort projects above NPR 6 billion are facilitated by the NSWIIF at Invest Nepal.',
      incentives: ['Income tax concessions for hotels and resorts in specified areas (Income Tax Act)', 'Customs duty concession on hotel equipment and machinery', '100% foreign ownership allowed for hotels and resorts', 'Repatriation of profits after tax (FITTA 2019)'],
      opps: ['Integrated resort sites around Pokhara and Lumbini', 'Cable car corridors in Gandaki Province', 'Heritage hotel conversions in Bhaktapur and Patan'] },
    energy: { overview: 'Hydropower, solar, wind and cross-border transmission are priority investments. DoED issues survey and generation licences; NEA signs power purchase agreements.',
      incentives: ['Income tax holiday for hydropower projects', 'Duty exemption on project machinery', 'Power purchase agreement with NEA'], opps: ['Storage hydropower projects', 'Solar parks in the Terai', 'Cross-border transmission lines'] },
    manufacturing: { overview: 'Cement, steel, pharmaceuticals and other industries register with the Department of Industry under the Industrial Enterprises Act 2020.',
      incentives: ['Tax concessions for industries in less developed areas', 'Duty concessions on raw materials for export-oriented industries'], opps: ['Cement and clinker plants in limestone-rich districts', 'Pharmaceutical parks'] }
  };

  function sectorById(id) { return O.data.SECTORS.find(function (s) { return s.id === id; }); }

  /* ---------- Search ---------- */
  O.screen({
    id: 'SEARCH', route: '/search', area: 'public', title: 'Search',
    render: function (ctx) {
      var q = (ctx.query.q || '').trim(), ql = q.toLowerCase();
      var words = ql.split(/\s+/).filter(Boolean);
      function hit(text) { text = text.toLowerCase(); return words.length && words.some(function (w) { return text.indexOf(w.replace(/s$/, '')) > -1; }); }
      var synonyms = { hotel: 'tourism', resort: 'tourism', hydro: 'energy', power: 'energy', cement: 'manufacturing', food: 'agro' };
      var sectors = O.data.SECTORS.filter(function (s) { return hit(s.label + ' ' + s.activities.join(' ')) || words.some(function (w) { return synonyms[w] === s.id; }); });
      var services = O.data.services.filter(function (s) { return hit(s.name + ' ' + s.output + ' ' + O.agency(s.agency).name) || (sectors.length && s.sectors.indexOf(sectors[0].id) > -1); });
      var kyaHit = '<div class="card card-pad row gap-5" style="border-left:4px solid var(--accent)"><span class="t-icon" style="width:48px;height:48px;border-radius:12px;background:var(--blue-100);color:var(--blue-700);display:inline-flex;align-items:center;justify-content:center">' + icon('sparkles') + '</span>' +
        '<div class="grow"><b>Not sure which approvals you need?</b><p class="text-2 mb-0">Know Your Approvals gives you the full list for your project in about five minutes.</p></div><a class="btn btn-primary" href="#/M2-01">Start Know Your Approvals</a></div>';
      var body = O.shell.pageHead(q ? 'Results for "' + q + '"' : 'Search', null, [{ label: 'Home', href: '#/home' }, { label: 'Search' }]) + '<div class="container col gap-5">' +
        '<form class="hero-search" data-search-page style="margin-top:0">' + icon('search') + '<input value="' + esc(q) + '" placeholder="Search services, sectors, laws…"><button class="btn btn-primary" type="submit">Search</button></form>';
      if (!sectors.length && !services.length) {
        body += '<div class="card">' + ui.empty({ icon: 'search-x', title: 'No results for "' + q + '"', text: 'Try other words, ask the assistant, or let Know Your Approvals work out what you need.', action: '<a class="btn btn-primary" href="#/M2-01">Start Know Your Approvals</a>' }) + '</div>';
      } else {
        if (sectors.length) body += '<div><div class="section-title"><h2>Sectors</h2></div><div class="grid grid-2">' + sectors.map(function (s) {
          return '<a class="card card-link tile" href="#/M1-02/' + s.id + '"><span class="t-icon">' + icon(s.icon) + '</span><span><h4>' + esc(s.label) + '</h4><p>' + esc(s.activities.join(' · ')) + '</p></span></a>';
        }).join('') + '</div></div>';
        body += kyaHit;
        if (services.length) body += '<div><div class="section-title"><h2>Services (' + services.length + ')</h2></div><div class="grid grid-2">' + services.slice(0, 12).map(serviceCard).join('') + '</div></div>';
      }
      return body + '</div>';
    },
    mount: function (ctx, root) {
      var f = O.$('[data-search-page]', root);
      f.addEventListener('submit', function (e) { e.preventDefault(); O.go('/search?q=' + encodeURIComponent(O.$('input', f).value)); });
    }
  });

  /* ---------- Service card (shared) ---------- */
  function serviceCard(s) {
    var ag = O.agency(s.agency);
    return '<a class="card card-link card-pad" href="#/M1-04/' + s.id + '" style="display:flex;flex-direction:column;gap:8px">' +
      '<div class="row row-between" style="align-items:flex-start"><b style="color:var(--blue-800)">' + esc(s.name) + '</b>' + (O.tierTag && s.tier ? O.tierTag(s.tier) : '') + (s.channel === 'offline' ? '<span class="tag">Paper office · Case Manager</span>' : s.mode === 'assisted' ? '<span class="tag">Assisted</span>' : '<span class="tag tag-src">Online</span>') + '</div>' +
      '<span class="text-sm text-2">' + icon('landmark', 'ic-sm') + ' ' + esc(ag.name) + '</span>' +
      '<div class="row row-wrap gap-2"><span class="chip chip-info">' + icon('clock', 'ic-sm') + esc(s.slaText) + '</span>' +
      '<span class="chip chip-outline">' + icon('receipt', 'ic-sm') + (s.fee == null ? 'Fee to be confirmed' : s.fee === 0 ? 'No fee' : (s.feeCurrency === 'USD' ? 'USD ' : 'NPR ') + O.fmt.num(s.fee)) + '</span>' +
      '<span class="chip chip-outline">' + esc(O.data.STAGES[s.stage].label) + '</span></div></a>';
  }
  O.ui.serviceCard = serviceCard;

  /* ---------- M1-02 Sector pages ---------- */
  O.screen({
    id: 'M1-02', route: '/M1-02/:sector', aliases: ['/sectors'], area: 'public', title: 'Sector pages',
    render: function (ctx) {
      var id = ctx.params.sector;
      if (!id || !sectorById(id)) {
        return O.shell.pageHead(t('nav.invest.sectors', 'Priority sectors'), 'Sectors given priority for investment in the IBN Master Manual. Choose a sector to see the usual approvals, incentives and opportunities.', [{ label: 'Home', href: '#/home' }, { label: 'Sectors' }]) +
          '<div class="container"><div class="grid grid-3">' + O.sectors().map(function (s) {
            return '<a class="card card-link tile" href="#/M1-02/' + s.id + '"><span class="t-icon">' + icon(s.icon) + '</span><span><h4>' + esc(s.label) + '</h4><p>' + esc(s.activities.slice(0, 3).join(' · ')) + '</p></span></a>';
          }).join('') + '</div></div>';
      }
      var sec = sectorById(id), txt = SECTOR_TEXT[id];
      var sample = O.clone(O.data.KYA_SAMPLE); sample.sector = id; sample.activity = sec.activities[0]; sample.investorType = 'jv';
      var typical = O.engine.kya(sample).items;
      return O.shell.pageHead(sec.label, txt ? esc(txt.overview) : ui.lorem(40) + ' ' + ui.todoTag('sector-content'), [{ label: 'Home', href: '#/home' }, { label: 'Sectors', href: '#/sectors' }, { label: sec.label }]) +
        '<div class="container grid" style="grid-template-columns:minmax(0,2fr) minmax(280px,1fr);align-items:start">' +
        '<div class="col gap-5">' +
          '<div class="card"><div class="card-head"><h3>Approvals usually needed</h3><span class="text-sm text-muted">For a typical ' + esc(sec.activities[0].toLowerCase()) + ' with foreign investment</span></div><div class="card-body">' +
          '<div class="table-wrap"><table class="table"><thead><tr><th>Approval</th><th>Agency</th><th>Stage</th><th class="num">Time standard</th></tr></thead><tbody>' +
          typical.map(function (i) { return '<tr class="clickable" data-href="#/M1-04/' + i.svc + '"><td><b>' + esc(i.service.name) + '</b></td><td>' + esc(i.agency.short) + '</td><td>' + esc(O.data.STAGES[i.stage].label) + '</td><td class="num">' + i.days + ' days</td></tr>'; }).join('') +
          '</tbody></table></div><p class="text-xs text-muted mt-4 mb-0">' + icon('info', 'ic-sm') + ' Your own list depends on your project. Use Know Your Approvals for an exact, personal list.</p></div></div>' +
          '<div class="card card-pad"><h3>Incentives and facilities</h3><ul>' + (IEA_INC[id] || []).concat(txt ? txt.incentives : []).concat(['Minimum customs duty on machinery and industrial equipment (IEA 2076 s.25(e))']).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><a class="text-sm" href="#/M1-06">All incentives</a></div>' +
          '<div class="card card-pad"><h3>Opportunities</h3><div class="grid grid-3">' + (txt ? txt.opps : ['Lorem ipsum opportunity', 'Dolor sit amet site', 'Consectetur project']).map(function (x) {
            return '<div class="card card-pad" style="box-shadow:none;background:var(--surface-2)">' + icon('map-pin') + ' <b>' + esc(x) + '</b><p class="text-sm text-muted mb-0 mt-2">' + ui.lorem(14) + '</p></div>';
          }).join('') + '</div><div class="mt-4">' + ui.todoTag('sector-opportunities') + '</div></div>' +
        '</div>' +
        '<aside class="col gap-4">' +
          '<div class="card card-pad" style="border-top:4px solid var(--accent)"><h4>' + icon('sparkles') + ' Plan your ' + esc(sec.label.split(' ')[0].toLowerCase()) + ' project</h4><p class="text-sm text-2">Answer a few questions to see exactly which approvals you need, in what order, with time and fees.</p>' +
          '<a class="btn btn-primary btn-block" href="#/M2-01?sector=' + id + '">' + icon('play') + 'Know Your Approvals</a></div>' +
          '<div class="card card-pad"><h4>Sector desk</h4><dl class="kv"><dt>Desk</dt><dd>' + esc(sec.label) + ' thematic desk, Invest Nepal</dd><dt>Phone</dt><dd>01-4XXXXXX ' + ui.todoTag('sector-desk') + '</dd><dt>Email</dt><dd>' + id + '.desk@demo.ibn.gov.np</dd></dl></div>' +
          '<div class="card card-pad"><h4>Key laws</h4><ul class="text-sm" style="padding-left:18px;margin:0"><li>Public-Private Partnership and Investment Act 2019</li><li>Foreign Investment and Technology Transfer Act 2019</li><li>Industrial Enterprises Act 2020</li>' + (id === 'tourism' ? '<li>Tourism Act 2035</li>' : '') + (id === 'energy' ? '<li>Electricity Act 2049</li>' : '') + '</ul></div>' +
        '</aside></div>';
    }
  });

  /* ---------- M1-03 Service catalogue ---------- */
  O.screen({
    id: 'M1-03', route: '/M1-03', aliases: ['/services'], area: 'public', title: 'Service catalogue',
    render: function (ctx) {
      var q = ctx.query;
      var list = O.data.services.filter(function (s) {
        return (!q.agency || s.agency === q.agency) && (!q.stage || s.stage === q.stage) && (!q.sector || s.sectors.indexOf('all') > -1 || s.sectors.indexOf(q.sector) > -1) &&
          (!q.investor || s.investor.indexOf(q.investor) > -1) && (!q.mode || s.mode === q.mode) && (!q.q || (s.name + ' ' + s.output).toLowerCase().indexOf(q.q.toLowerCase()) > -1);
      });
      function sel(key, label, opts) {
        return '<div class="field"><label>' + label + '</label><select class="select" data-filter="' + key + '"><option value="">All</option>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (q[key] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>';
      }
      return O.shell.pageHead(t('nav.services.catalogue', 'Service catalogue'), 'Every service the single window offers, with its time standard and fee. ' + O.data.services.length + ' representative services shown of the 126 listed in the NSWIIF procedures.', [{ label: 'Home', href: '#/home' }, { label: 'Service catalogue' }]) +
        '<div class="container grid" style="grid-template-columns:260px minmax(0,1fr);align-items:start">' +
        '<aside class="card card-pad"><h4>' + icon('sliders-horizontal', 'ic-sm') + ' Filter</h4>' +
          '<div class="field"><label>Keyword</label><input class="input" data-filter="q" value="' + esc(q.q || '') + '" placeholder="e.g. visa"></div>' +
          sel('agency', 'Agency', O.data.agencies.map(function (a) { return [a.id, a.short + ' — ' + a.name]; })) +
          sel('sector', 'Sector', O.sectors().map(function (s) { return [s.id, s.label]; })) +
          sel('investor', 'Investor type', [['foreign', 'Foreign'], ['jv', 'Joint venture'], ['domestic', 'Nepali']]) +
          sel('stage', 'Stage', Object.keys(O.data.STAGES).map(function (k) { return [k, O.data.STAGES[k].label]; })) +
          sel('mode', 'How to apply', [['online', 'Online'], ['assisted', 'Assisted (NSWIIF desk)']]) +
          '<a class="btn btn-ghost btn-sm" href="#/M1-03">Clear filters</a></aside>' +
        '<div><p class="text-2"><b>' + list.length + '</b> services</p>' + (list.length ? '<div class="grid grid-2">' + list.map(serviceCard).join('') + '</div>' :
          '<div class="card">' + ui.empty({ icon: 'search-x', title: 'No services match these filters', text: 'Clear a filter, or use Know Your Approvals.', action: '<a class="btn btn-primary" href="#/M2-01">Know Your Approvals</a>' }) + '</div>') + '</div></div>';
    },
    mount: function (ctx, root) {
      function apply() {
        var parts = O.$$('[data-filter]', root).filter(function (el) { return el.value; }).map(function (el) { return el.getAttribute('data-filter') + '=' + encodeURIComponent(el.value); });
        O.go('/M1-03' + (parts.length ? '?' + parts.join('&') : ''));
      }
      O.$$('select[data-filter]', root).forEach(function (el) { el.addEventListener('change', apply); });
      O.$('input[data-filter]', root).addEventListener('change', apply);
    }
  });

  /* ---------- M1-04 Service detail ---------- */
  O.screen({
    id: 'M1-04', route: '/M1-04/:svc', area: 'public', title: 'Service detail',
    render: function (ctx) {
      var s = O.service(ctx.params.svc || ctx.params.rest);
      if (!s) return '<div class="container">' + ui.empty({ icon: 'search-x', title: 'Service not found' }) + '</div>';
      var ag = O.agency(s.agency), tier = O.data.TIERS[ag.tier];
      var docs = s.docs.length ? s.docs : ['Application through the Common Application Form', 'Company documents from your Entity Locker'];
      var who = s.investor.length === 3 ? 'Foreign, joint-venture and Nepali investors' : 'Foreign investors and joint ventures';
      return O.shell.pageHead(s.name, esc(s.output) + ' — issued by ' + esc(ag.name) + '.', [{ label: 'Home', href: '#/home' }, { label: 'Service catalogue', href: '#/M1-03' }, { label: s.name }]) +
        '<div class="container grid" style="grid-template-columns:minmax(0,2fr) minmax(280px,1fr);align-items:start">' +
        '<div class="col gap-5">' +
          '<div class="card card-pad"><h3>What this service is</h3><p class="text-2">' + esc(s.name) + ' results in: <b>' + esc(s.output) + '</b>.' + (s.note ? ' ' + esc(s.note) + '.' : '') + '</p>' +
            '<h4 class="mt-4">Who needs it</h4><p class="text-2">' + who + (s.sectors[0] !== 'all' ? ' in the ' + s.sectors.map(function (x) { return (sectorById(x) || {}).label || x; }).join(', ') + ' sector' : '') + '.</p>' +
            '<h4 class="mt-4">Documents</h4><ul>' + docs.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' +
            '<p class="text-sm text-muted">' + icon('folder-lock', 'ic-sm') + ' Documents already in your Entity Locker are attached automatically — you upload each document once.</p>' +
            '<h4 class="mt-4">Steps</h4>' + ui.hstepper(s.steps.map(function (st) { return { label: st }; })) + '</div>' +
          '<div class="card card-pad"><h3>Frequently asked questions</h3>' +
            '<details class="acc"><summary>Can I apply for this together with other services?' + icon('chevron-down') + '</summary><div class="acc-body">Yes. The Common Application Form lets you apply for several services at once, with one payment.</div></details>' +
            '<details class="acc"><summary>What if the agency needs more information?' + icon('chevron-down') + '</summary><div class="acc-body">The officer raises one consolidated query. The time clock pauses until you reply and restarts when you do.</div></details>' +
            '<details class="acc"><summary>Can I apply in person?' + icon('chevron-down') + '</summary><div class="acc-body">Yes. NSWIIF desk officers fill in the same form for you in assisted mode.</div></details></div>' +
        '</div>' +
        '<aside class="col gap-4"><div class="card card-pad" style="border-top:4px solid var(--blue-600)">' +
          '<dl class="kv"><dt>Time standard</dt><dd>' + esc(s.slaText) + ' <span class="text-xs text-muted">(NSWIIF, SoP)</span>' + (s.annexMax ? '<div class="text-xs text-muted">Agency statutory maximum: ' + esc(s.annexMax) + ' (Annex 9)</div>' : '') + (s.assumed ? '<div class="text-xs"><a href="#/disclaimer">' + icon('info', 'ic-sm') + ' Assumed — see note</a></div>' : '') + '</dd><dt>Fee</dt><dd>' + (s.fee == null ? 'As per the agency fee schedule' : s.fee === 0 ? 'No fee' : (s.feeCurrency === 'USD' ? 'USD ' : 'NPR ') + O.fmt.num(s.fee) + (s.feeTodo ? ' <span class="text-xs text-muted">(illustrative)</span>' : '')) + (s.feeNote ? '<div class="text-xs text-muted">' + esc(s.feeNote) + '</div>' : '') + '</dd>' +
          '<dt>Agency</dt><dd>' + esc(ag.name) + '</dd><dt>Stage</dt><dd>' + esc(O.data.STAGES[s.stage].label) + '</dd><dt>How to apply</dt><dd>' + (s.channel === 'offline' ? 'Apply online; the office works on paper (' + (s.channelText || 'paper') + '), so your Case Manager carries the file and brings the decision back' : s.mode === 'assisted' ? 'Online, with NSWIIF desk support' + (s.channelText ? ' (' + s.channelText + ')' : '') : 'Fully online') + '</dd>' +
          (s.legal ? '<dt>Legal basis</dt><dd><a href="#/M1-05">' + esc(s.legal) + '</a></dd>' : '') + '</dl>' +
          '<a class="btn btn-primary btn-block mt-4" href="#/M7-01?add=' + s.id + '">' + icon('square-pen') + 'Apply</a>' +
          '<a class="btn btn-secondary btn-block mt-2" href="#/M2-01">' + icon('sparkles') + 'Check what else I need</a></div>' +
          '<div class="help-panel"><h5>' + icon('life-buoy') + ' Need help?</h5><p class="text-sm mb-2">Ask the assistant, or talk to an NSWIIF officer.</p><button class="btn btn-secondary btn-sm" data-talk>' + icon('headset', 'ic-sm') + 'Talk to an officer</button></div>' +
          '<p class="text-xs text-muted">' + icon('history', 'ic-sm') + ' Last updated ' + O.fmt.date(O.store.today()) + ' · ' + esc(ag.short) + ' integration: ' + esc(tier.label) + '</p></aside></div>';
    },
    mount: function (ctx, root) {
      O.on(root, 'click', '[data-talk]', function () { O.ui.toast('Request sent', 'An NSWIIF officer will call you back within one working day.', 'ok'); });
    }
  });
})(window.OSSC);
