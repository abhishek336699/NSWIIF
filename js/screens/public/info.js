/* =====================================================================
   Public information pages (bilingual shell)
   M1-05 Acts, rules and policies library · M1-06 Incentives and facilities
   M1-08 Citizen charter, FAQs and contact
   /about · /about/mandate · /about/organisation · /about/agencies
   /invest/routes · /track · /contact · /news · /privacy · /terms · /sitemap · /links
   Content from the NSWIIF SoP, Annexes and IBN Master Manual; gaps are
   placeholders tagged "Content to be supplied" (docs/content-register.md).
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, t = function (k, e) { return O.t(k, e); };
  var HOME = { label: 'Home', href: '#/home' };

  function page(id, route, title, render, extra) { O.screen(Object.assign({ id: id, route: route, area: 'public', title: title, render: render }, extra || {})); }
  function head(title, lead, crumbs) { return O.shell.pageHead(title, lead, [HOME].concat(crumbs || [{ label: title }])); }

  /* ---------------- M1-05 Acts, rules and policies ---------------- */
  var LAWS = [
    ['Public-Private Partnership and Investment Act', 'सार्वजनिक-निजी साझेदारी तथा लगानी ऐन', 'Act', '2019 (2075)', '2024-03-12', 'Investment, PPP', 'https://doind.gov.np/detail/8c27447c-b630-407d-bbe5-c10a476b6890'],
    ['Public-Private Partnership and Investment Regulation', 'सार्वजनिक-निजी साझेदारी तथा लगानी नियमावली', 'Regulation', '2020 (2077)', '2023-07-02', 'Investment, PPP'],
    ['Foreign Investment and Technology Transfer Act', 'विदेशी लगानी तथा प्रविधि हस्तान्तरण ऐन', 'Act', '2019 (2075)', '2022-05-30', 'Foreign investment'],
    ['Industrial Enterprises Act', 'औद्योगिक व्यवसाय ऐन', 'Act', '2020 (2076)', '2020-02-11', 'Industry', 'https://doind.gov.np/detail/17db8cd7-2c51-4bcd-baa2-f80d5954e170'],
    ['Companies Act', 'कम्पनी ऐन', 'Act', '2006 (2063)', '2023-01-15', 'Company', 'https://ocr.gov.np/ocr/public/images/pdf/the-companies-act%202006-english.pdf'],
    ['Labour Act', 'श्रम ऐन', 'Act', '2017 (2074)', '2021-09-04', 'Labour'],
    ['Environment Protection Act', 'वातावरण संरक्षण ऐन', 'Act', '2019 (2076)', '2019-09-24', 'Environment'],
    ['Environment Protection Regulation', 'वातावरण संरक्षण नियमावली', 'Regulation', '2020 (2077)', '2024-01-08', 'Environment', 'https://doind.gov.np/detail/e260f437-5e24-4c86-9f5b-64881ce39498'],
    ['Electricity Act', 'विद्युत ऐन', 'Act', '1992 (2049)', '2019-06-17', 'Energy'],
    ['Land Acquisition Act', 'जग्गा प्राप्ति ऐन', 'Act', '1977 (2034)', '2019-03-11', 'Land'],
    ['Policy on Registration, Use and Leasing of Government Land', 'सरकारी जग्गा दर्ता, उपयोग तथा भाडा नीति', 'Policy', '2022 (2079)', '2022-11-20', 'Land'],
    ['NSWIIF Standard Operating Procedures (draft)', 'उद्योग तथा लगानी सहजीकरणका लागि राष्ट्रिय एकल विन्डो मानक कार्यविधि', 'SOP', '2025 (2082)', '2025-09-10', 'NSWIIF'],
    ['IBN Guidelines on the Swiss Challenge', 'स्विस च्यालेन्ज निर्देशिका', 'Guideline', '2025 (2082)', '2025-04-01', 'PPP'],
    ['Industrial Enterprises Rules', 'औद्योगिक व्यवसाय नियमावली', 'Regulation', '2022 (2078)', '2022-04-05', 'Industry', 'https://doind.gov.np/detail/5f51b86c-3d73-4d86-961f-48ab8292242a'],
    ['Foreign Investment and Technology Transfer Rules', 'विदेशी लगानी तथा प्रविधि हस्तान्तरण नियमावली', 'Regulation', '2021 (2077)', '2023-05-19', 'Foreign investment', 'https://doind.gov.np/detail/0397fe99-359e-41b7-a5b2-bea45ab9e96a'],
    ['Special Economic Zone Act', 'विशेष आर्थिक क्षेत्र ऐन', 'Act', '2016 (2073)', '2019-03-11', 'SEZ', 'https://doind.gov.np/detail/8cc4ef31-08db-498e-9be5-ac4e39c32323'],
    ['Act Amending Some Nepal Acts for Investment Facilitation', 'लगानी सहजीकरण सम्बन्धी केही नेपाल ऐनलाई संशोधन गर्ने ऐन', 'Act', '2025 (2081)', '2025-01-15', 'Investment', 'https://doind.gov.np/detail/982cb060-88a1-46f6-b61f-b7602e10f812'],
    ['Foreign Investment Policy', 'विदेशी लगानी नीति', 'Policy', '2014 (2071)', '2014-06-01', 'Foreign investment', 'https://doind.gov.np/detail/41a97603-8641-4c0a-876a-3d381ac78c7f'],
    ['Industrial Policy', 'औद्योगिक नीति', 'Policy', '2011 (2067)', '2011-01-01', 'Industry', 'https://doind.gov.np/detail/1bab897f-64d7-450f-ab7e-1b60b2d70354'],
    ['Mines and Minerals Act', 'खानी तथा खनिज पदार्थ ऐन', 'Act', '1985 (2042)', '2019-03-11', 'Mining', 'https://doind.gov.np/detail/e989b0c7-fc02-4a6c-8a60-f0aa0a95e365']
  ];
  page('M1-05', '/M1-05', 'Acts, rules and policies', function (ctx) {
    var q = (ctx.query.q || '').toLowerCase(), ty = ctx.query.type || '';
    var list = LAWS.filter(function (l) { return (!q || (l[0] + l[1] + l[5]).toLowerCase().indexOf(q) > -1) && (!ty || l[2] === ty); });
    return head(t('nav.laws', 'Acts and policies'), 'Laws, regulations, policies and procedures that govern investment and the NSWIIF. Titles in both languages, with the date of the last amendment.') +
      '<div class="container"><div class="card card-pad row row-wrap gap-2 mb-4"><input class="input" style="max-width:360px" placeholder="Search title or subject…" data-q value="' + esc(ctx.query.q || '') + '">' +
      ['', 'Act', 'Regulation', 'Policy', 'SOP', 'Guideline'].map(function (x) { return '<a class="chip ' + (ty === x ? 'chip-info' : 'chip-outline') + '" href="#/M1-05' + (x ? '?type=' + x : '') + '">' + (x || 'All') + '</a>'; }).join('') + '</div>' +
      '<div class="card">' + ui.table([{ key: 0, label: 'Title', render: function (l) { return '<b>' + esc(l[0]) + '</b><div class="text-sm text-muted ne">' + esc(l[1]) + '</div>'; } }, { key: 2, label: 'Type', render: function (l) { return '<span class="tag">' + l[2] + '</span>'; } },
        { key: 3, label: 'Year', render: function (l) { return esc(l[3]); } }, { key: 4, label: 'Last amended', render: function (l) { return O.fmt.date(l[4]); } }, { key: 5, label: 'Subject', render: function (l) { return esc(l[5]); } },
        { key: 6, label: '', sort: false, render: function (l) { return l[6] ? '<a class="btn btn-secondary btn-sm" href="' + esc(l[6]) + '" target="_blank" rel="noopener">' + icon('external-link', 'ic-sm') + 'Official copy</a>' : '<span class="text-xs text-muted">Link to be added</span>'; } }], list, { emptyTitle: 'No documents found' }) +
      '<div class="card-foot text-xs text-muted">' + icon('info', 'ic-sm') + ' Official copies open on doind.gov.np or ocr.gov.np (internet needed). Links for the remaining titles are to be added.</div></div></div>';
  }, { mount: function (ctx, root) { var i = O.$('[data-q]', root); i.addEventListener('change', function () { O.go('/M1-05?q=' + encodeURIComponent(i.value)); });  } });

  /* ---------------- M1-06 Incentives ---------------- */
  /* Rates from the Industrial Enterprises Act 2076 ss.24–25 (official text, read 29 Nov 2026) and the IBN Master Manual */
  var INC = [
    ['Manufacturing industry: 20% off the income-tax rate', 'Tax', 'Any manufacturing industry; a further 5% off on export income', 'Industrial Enterprises Act 2076 s.24(2)(a)', 'Claim in the annual tax return with the DoI recommendation'],
    ['Infrastructure industry: 40% off the income-tax rate', 'Tax', 'Roads, bridges, tunnels, ropeways, railways, airports, industrial structures', 'Industrial Enterprises Act 2076 s.24(2)(b)', 'Claim in the annual tax return'],
    ['Industries in less developed regions: 90 / 80 / 70% off for 10 years', 'Tax', 'Manufacturing in least developed / underdeveloped / less developed regions (Schedule 10)', 'Industrial Enterprises Act 2076 s.24(2)(c)', 'From the start of commercial production'],
    ['Tourism above NPR 2 billion: 100% for 5 years, then 50% for 3', 'Tax', 'Tourism industries investing more than NPR 2 billion', 'Industrial Enterprises Act 2076 s.24(2)(k)', 'From the start of transactions; DoI recommendation through the NSWIIF'],
    ['Large manufacturing: 100% for 5 years, then 50% for 3', 'Tax', 'Manufacturing above NPR 1 billion with more than 500 direct jobs', 'Industrial Enterprises Act 2076 s.24(2)(h)', 'Claim through the NSWIIF (DoI, about 20 working days)'],
    ['Hydropower, solar, wind, biomass: 100% for 10 years, then 50% for 5', 'Tax', 'Hydropower operating by Chaitra 2080; solar, wind and biomass generation', 'Industrial Enterprises Act 2076 s.24(2)(i)', 'Claim in the annual tax return'],
    ['Employment-based concession: 15% or 25%', 'Tax', '300+ (15%) or 1,200+ (25%) Nepali employees; a further 15% if half are women, Dalit or persons with disabilities', 'Industrial Enterprises Act 2076 s.24(2)(m)', 'Claim in the annual tax return'],
    ['Minimum customs duty on machinery', 'Customs', 'Machinery, generators and industrial equipment imported by an industry', 'Industrial Enterprises Act 2076 s.25(e)', 'Apply through the NSWIIF (Department of Customs)'],
    ['Duty drawback and bonded raw materials', 'Customs', 'Export-oriented industries', 'Industrial Enterprises Act 2076 s.25(a)–(c)', 'Refund through the National Single Window for Industry and Investment Facilitation'],
    ['100% foreign ownership', 'Non-tax', 'Most sectors, except the negative list (21 areas); minimum NPR 20 million', 'FITTA 2019; doind.gov.np', 'Through FDI approval'],
    ['Repatriation of profits and capital', 'Non-tax', 'All approved foreign investments; expatriates may send home 75% of their salary', 'FITTA 2019 s.20; doind.gov.np', 'IBN/DoI recommendation, then NRB approval (20 working days)'],
    ['Viability gap funding and guarantees', 'Financial', 'PPP projects that are economically but not financially viable', 'PPPIA 2019; IBN Master Manual', 'Decided during PPP structuring']
  ];
  page('M1-06', '/M1-06', 'Incentives and facilities', function (ctx) {
    var f = ctx.query.f || '';
    return head(t('nav.invest.incentives', 'Incentives and facilities'), 'Tax and non-tax incentives for investors, with who is eligible and how to claim them. Rates change with each Finance Act — confirm with the agency.') +
      '<div class="container"><div class="row gap-2 mb-4">' + ['', 'Tax', 'Customs', 'Financial', 'Non-tax'].map(function (x) { return '<a class="chip ' + (f === x ? 'chip-info' : 'chip-outline') + '" href="#/M1-06' + (x ? '?f=' + x : '') + '">' + (x || 'All') + '</a>'; }).join('') + '</div>' +
      '<div class="grid grid-3">' + INC.filter(function (x) { return !f || x[1] === f; }).map(function (x) {
        return '<div class="card card-pad col gap-2"><div class="row row-between"><b>' + esc(x[0]) + '</b><span class="tag">' + x[1] + '</span></div><div class="text-sm"><b>Who:</b> ' + esc(x[2]) + '</div><div class="text-sm"><b>How to claim:</b> ' + esc(x[4]) + '</div><div class="text-xs text-muted">' + icon('scale', 'ic-sm') + ' ' + esc(x[3]) + '</div></div>';
      }).join('') + '</div><p class="mt-4 text-sm text-muted">' + icon('info', 'ic-sm') + ' Rates from the Industrial Enterprises Act 2076 (sections 24–25). Other concessions may apply under the Income Tax Act and the annual Finance Act.</p>' +
      '<div class="card card-pad row gap-4 mt-4"><span class="t-icon">' + icon('sparkles') + '</span><div class="grow"><b>Which incentives apply to my project?</b><div class="text-sm text-2">Know Your Approvals shows the approvals and the incentives linked to your sector and location.</div></div><a class="btn btn-primary" href="#/M2-01">Know Your Approvals</a></div></div>';
  });

  /* ---------------- M1-08 Citizen charter, FAQs, contact ---------------- */
  var CHARTER = [['Company registration', 'OCR', '3–5'], ['PAN / VAT registration', 'IRD', '2–5'], ['Foreign investment approval (FITTA)', 'DoI', '15'], ['Foreign investment recording', 'NRB', '15'], ['Industry registration', 'DoI', '10'], ['Business visa', 'DoImm', '7'], ['Work permit', 'DoLOS', '10'], ['Customs duty exemption', 'DoC', '10'], ['IEE / BES approval', 'Line ministry', '50'], ['EIA approval', 'MoFE', '180'], ['Grievance — acknowledgement', 'NSWIIF', '1 day'], ['Grievance — routine resolution', 'NSWIIF GRC', '3–5']];
  var FAQS = [['Who can use the NSWIIF at Invest Nepal?', 'Investors in projects above NPR 6 billion and PPP projects under the Investment Board. Smaller projects use the Department of Industry OSS through the same single window.'],
    ['Do I have to visit an office?', 'No. Most services are fully online. Some steps (for example biometric verification) need a visit; NSWIIF desk officers can also fill in forms for you in assisted mode.'],
    ['How do I know how long my application will take?', 'Every service shows its time standard. Your dashboard shows a time clock for each application, which pauses only while the agency waits for you.'],
    ['What if an agency is late?', 'Raise a grievance. It is acknowledged within 24 hours and moves up automatically if not solved in time.'],
    ['Can I apply for several approvals at once?', 'Yes. The Common Application Form bundles several services with one form and one payment.'],
    ['Which sectors are closed to foreign investment?', '21 areas, mainly cottage industries, personal services, arms and explosives, radioactive materials, real estate (except construction), security printing, retail (except international chains), poultry, fisheries, bee keeping and rural tourism. Consultancy services are capped at 51%. Technology transfer is allowed even in closed areas. (Department of Industry)'],
    ['Is there a minimum foreign investment?', 'Yes — at least NPR 20 million per project, with no upper limit. (Department of Industry)'],
    ['Are there limits on foreign shareholding?', 'In a few sectors: aeroplane services and telephone services up to 80%, consultancy up to 51%; casinos need a local partner. (Department of Industry)'],
    ['Can I invest in kind instead of cash?', 'Yes. Cash must come in convertible foreign currency through the banking channel, directly to the company. Investment as machinery or equipment needs prior approval from the Department of Industry. (Department of Industry)'],
    ['What changes need approval after registration?', 'Change of company name, owner or investor, production capacity, product, location or electricity capacity; foreign investment in the existing industry (share purchase, loan, technology transfer); extending the operation date; closing the industry. (Department of Industry)'],
    ['How much salary can expatriates send home?', 'Up to 75% of their salary, allowances and emoluments, in convertible currency. (Department of Industry)'],
    ['Can a single investor own a company?', 'Yes, a single-shareholder company is allowed without a local or foreign partner. (Department of Industry)'],
    ['Are foreign and local investors treated equally?', 'Yes. All investors get the facilities and incentives in the law without discrimination. (Department of Industry)'],
    ['Is my data shared without my consent?', 'Documents in your Entity Locker are shared only with your consent, for a purpose and a time limit. You can see every use in the consent log.']];
  O.data.FAQS = FAQS;
  page('M1-08', '/M1-08', 'Citizen charter, FAQs and contact', function () {
    return head(t('nav.about.charter', 'Citizen charter'), O.cms ? O.cms.text('charter.lead', 'Our service standards, the questions investors ask most, and how to reach us.') : 'Our service standards, the questions investors ask most, and how to reach us.') +
      '<div class="container grid" style="grid-template-columns:minmax(0,1.4fr) minmax(300px,1fr);align-items:start"><div class="col gap-4">' +
      '<div class="card"><div class="card-head"><h3>' + icon('scroll-text') + ' Service standards</h3><span class="text-sm text-muted">Working days, from a complete application</span></div>' +
        '<table class="table"><thead><tr><th>Service</th><th>Agency</th><th class="num">Time standard</th></tr></thead><tbody>' + CHARTER.map(function (c) { return '<tr><td>' + esc(c[0]) + '</td><td>' + esc(c[1]) + '</td><td class="num">' + esc(c[2]) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<div class="card-foot text-xs">Source: NSWIIF SoP, Chapter 5 and Annex 2. Target: ≥ 90% of applications decided within the time standard.</div></div>' +
      '<div class="card card-pad"><h3>' + icon('circle-help') + ' Frequently asked questions</h3>' + (O.cms ? O.cms.published('faqs').map(function (x) { return O.i18n && O.i18n.active() && x.titleNe ? [x.titleNe, x.ne || x.en] : [x.title, x.en]; }) : FAQS).map(function (f) { return '<details class="acc"><summary>' + esc(f[0]) + icon('chevron-down') + '</summary><div class="acc-body">' + esc(f[1]) + '</div></details>'; }).join('') + '<p class="text-xs mt-2 mb-0">' + ui.todoTag('faqs') + '</p></div></div>' +
      '<div class="col gap-4"><div class="card card-pad"><h3>' + icon('phone') + ' Contact</h3><dl class="kv"><dt>Address</dt><dd>Kathmandu, Nepal</dd><dt>Helpline</dt><dd>+977 00000-00000</dd><dt>Email</dt><dd>nswiif@demo.ibn.gov.np</dd><dt>Hours</dt><dd>Mon–Fri, 09:00–16:00 (winter, Kartik 16 – Magh 15) · 09:00–17:00 (summer)</dd></dl></div>' +
      '<div class="card card-pad"><h3>' + icon('heart-handshake') + ' Our commitments</h3><ul class="text-sm" style="padding-left:18px;margin:0"><li>One form, one payment, one place to track</li><li>One consolidated query — not several rounds</li><li>Reasons for every query, rejection and delay</li><li>Same service online and at the desk</li><li>Zero tolerance for corruption; conflict-of-interest declarations by officials</li></ul></div>' +
      '<div class="card card-pad"><h3>' + icon('megaphone') + ' Not satisfied?</h3><p class="text-sm text-2">Raise a grievance — acknowledged within 24 hours.</p><a class="btn btn-primary btn-block" href="#/M13-01">Raise a grievance</a></div></div></div>';
  });

  /* ---------------- About ---------------- */
  page('ABOUT', '/about', 'About the NSWIIF', function () {
    return head(t('nav.about.ossc', 'About the National Single Window for Industry and Investment Facilitation'), 'A single window for investors in large and strategic projects — from approval to repatriation.', [{ label: 'About' }]) +
      '<div class="container grid" style="grid-template-columns:minmax(0,1.5fr) minmax(280px,1fr);align-items:start"><div class="col gap-4"><div class="card card-pad"><h3>What the NSWIIF does</h3>' +
      '<p class="text-2">The National Single Window for Industry and Investment Facilitation at Invest Nepal brings together officials of the ministries, departments and agencies an investor deals with, so that approvals, registrations, permits and support services are obtained through one institutional interface.</p>' +
      '<div class="grid grid-2">' + [['building-2', 'Company, industry and tax registration'], ['globe', 'Foreign investment approval and recording'], ['id-card', 'Visas and work permits'], ['map', 'Land acquisition and lease facilitation'], ['trees', 'Environmental assessment approvals'], ['zap', 'Access to power, roads and infrastructure'], ['badge-percent', 'Incentives and concessions'], ['handshake', 'Aftercare, expansion and grievance redress']].map(function (x) { return '<div class="tile" style="padding:8px 0"><span class="t-icon">' + icon(x[0]) + '</span><span><p style="color:var(--ink)">' + x[1] + '</p></span></div>'; }).join('') + '</div></div>' +
      '<div class="card card-pad"><h3>Objectives</h3><ul class="text-2"><li>Cut bureaucratic delays through time-bound service delivery</li><li>Improve transparency with real-time tracking</li><li>Coordinate agencies through one case manager per project</li><li>Feed investor experience back into policy</li></ul></div>' +
      '<div class="card card-pad"><div class="row row-between"><h3 class="mb-0">Vision and mission</h3><span class="tag">Draft — for approval</span></div><p class="mt-2"><b>Vision:</b> One front door for every large investment in Nepal — fast, predictable and transparent.</p><p><b>Mission:</b> To deliver every approval, permit and support service an investor needs through a single window, within published time standards, by coordinating all government agencies under PPPIA 2019 section 46.</p><p class="text-xs text-muted mb-0">Adapted from PPPIA s.46 and the Department of Industry NSWIIF description. Motto of the Department of Industry: उद्यमशील संस्कृतिः राष्ट्रको समृद्धि (Entrepreneurial culture: national prosperity).</p></div></div>' +
      '<div class="col gap-4"><a class="card card-link card-pad" href="#/about/mandate"><b>' + icon('scale') + ' Mandate and legal basis</b><p class="text-sm text-2 mb-0">PPPIA 2019 s.46 · PPPIR 2020 r.46</p></a><a class="card card-link card-pad" href="#/about/organisation"><b>' + icon('network') + ' Organisation</b><p class="text-sm text-2 mb-0">Board, CEO, directorates and the NSWIIF</p></a><a class="card card-link card-pad" href="#/about/agencies"><b>' + icon('landmark') + ' Participating agencies</b><p class="text-sm text-2 mb-0">14 agencies with desks at the NSWIIF</p></a><a class="card card-link card-pad" href="#/invest/routes"><b>' + icon('route') + ' Investment routes</b><p class="text-sm text-2 mb-0">PPP and private investment, with timelines</p></a></div></div>';
  });
  page('ABOUT-M', '/about/mandate', 'Mandate and legal basis', function () {
    var f = ['Evaluate investment proposals and proceed with approval', 'Company, tax and industry registration, foreign exchange permits, other licences', 'Work permits and visas', 'Private land acquisition facilitation', 'Lease of government or forest land', 'Approval of environmental assessment studies', 'Access to infrastructure', 'Financial and non-financial incentives', 'Foreign currency exchange services', 'Other coordination and facilitation'];
    return head(t('nav.about.mandate', 'Mandate and legal basis'), null, [{ label: 'About', href: '#/about' }, { label: 'Mandate' }]) +
      '<div class="container grid grid-2" style="align-items:start"><div class="card card-pad"><h3>Public-Private Partnership and Investment Act 2019, section 46</h3><p class="text-2">The Office may establish a One Stop Service Centre to facilitate survey permissions, MoUs, investment permissions and agreements. It comprises officials of the ministries, departments, authorities, public corporations, Nepal Rastra Bank and other agencies. Its functions:</p><ol class="text-sm">' + f.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></div>' +
      '<div class="col gap-4"><div class="card card-pad"><h3>PPP and Investment Regulation 2020, rule 46</h3><p class="text-2 text-sm">Lists the agencies represented at the NSWIIF (MoLMCPA, MoPIT, MoFE, NRB, Immigration, IRD, DoI, DoMG, Customs, DoLOS, DoED, OCR, NTA, NEA) and its tasks: a one-door system for registrations and permits, PAN, FDI and repatriation recommendations, infrastructure, work permits and visas, the investment portal, and changes to capital, objectives and location.</p></div>' +
      '<div class="card card-pad"><h3>Eligibility</h3><p class="text-2 text-sm mb-0">The Invest Nepal NSWIIF facilitates projects above <b>NPR 6 billion</b> and PPP projects under the Investment Board. Projects below this are facilitated by the Department of Industry OSS.</p></div></div></div>';
  });
  page('ABOUT-O', '/about/organisation', 'Organisation', function () {
    var D = [['PAFM', 'Planning, Administration and Financial Management', 'Planning, budget, HR, legal vetting, monitoring of agreements; administrative oversight of the NSWIIF'], ['PPP', 'Public-Private Partnership', 'PPP policy, screening of proposals, procurement, PDA negotiation'], ['IPF', 'Investment Promotion and Facilitation', 'Operates the NSWIIF; FDI approval, repatriation, aftercare, grievances'], ['PDM', 'Project Development and Management', 'Project pipeline, feasibility, structuring, EIA/IEE review, post-financial-close compliance']];
    return head(t('nav.about.org', 'Organisation'), 'The Investment Board, Invest Nepal and where the NSWIIF sits.', [{ label: 'About', href: '#/about' }, { label: 'Organisation' }]) +
      '<div class="container"><div class="org"><div class="org-n top">' + icon('landmark') + '<b>Investment Board Nepal</b><span>Chaired by the Prime Minister</span></div><div class="org-line"></div>' +
      '<div class="org-n">' + icon('user-round') + '<b>Chief Executive Officer</b><span>Chairs the Inter-Agency Coordination Committee</span></div><div class="org-line"></div>' +
      '<div class="org-row">' + D.map(function (d) { return '<div class="org-n sm' + (d[0] === 'IPF' ? ' hl' : '') + '"><b>' + d[0] + ' Directorate</b><span>' + d[1] + '</span><small>' + d[2] + '</small></div>'; }).join('') + '</div><div class="org-line"></div>' +
      '<div class="org-n hl">' + icon('door-open') + '<b>National Single Window for Industry and Investment Facilitation</b><span>Shared delivery interface — agency desks, case managers, helpdesk, grievance cell</span></div></div>' +
      '<div class="card card-pad mt-4"><h4>Key positions</h4><div class="grid grid-3 text-sm">' + [['Chief Executive Officer', 'Chairs the Inter-agency Coordination Committee (ICC)'], ['Joint Secretary, IPF Directorate', 'Head of the NSWIIF'], ['Directors, PAFM / PPP / PDM', 'Directorate heads'], ['Aftercare Case Managers', 'One per project, PDA/PIA to exit'], ['Agency focal officers', 'Desk officers of the participating agencies'], ['Grievance Redressal Cell', 'First level for complaints']].map(function (x) { return '<div class="note-row">' + icon('user-round', 'ic-sm') + '<span><b>' + x[0] + '</b><br><span class="text-muted">' + x[1] + '</span></span></div>'; }).join('') + '</div><p class="text-xs text-muted mt-2 mb-0">Designations only — names and photos are not shown in this demonstration.</p></div></div>';
  });
  page('ABOUT-A', '/about/agencies', 'Participating agencies', function () {
    return head(t('nav.about.agencies', 'Participating agencies'), 'Agencies with desks at the NSWIIF. Whichever agency handles your application, you use the same single window.', [{ label: 'About', href: '#/about' }, { label: 'Agencies' }]) +
      '<div class="container grid grid-3">' + O.data.agencies.filter(function (a) { return !a.extra; }).map(function (a) {
        var n = O.data.services.filter(function (s) { return s.agency === a.id; }).length;
        return '<a class="card card-link card-pad col gap-2" href="#/M1-03?agency=' + a.id + '"><div class="row row-between"><b>' + esc(a.name) + '</b><span class="tag">' + esc(a.short) + '</span></div><div class="text-sm ne text-2">' + esc(a.ne) + '</div><div class="text-sm">' + icon('list', 'ic-sm') + ' ' + n + ' service' + (n === 1 ? '' : 's') + ' in the catalogue</div><div class="text-xs text-muted">' + (a.id === 'DOI' ? 'Tripureshwor, Kathmandu · 01-5356212 · info@doind.gov.np' : 'Desk: Focal Officer (contact via the NSWIIF)') + '</div></a>';
      }).join('') + '</div>';
  });

  /* ---------------- Investment routes ---------------- */
  page('ROUTES', '/invest/routes', 'Investment routes', function () {
    var rows = [['Identification', '1–2 mo', 'n/a', '1–2 mo', '1–2 mo'], ['Pre-feasibility', '3–4 mo', '1–2 mo review', '2–3 mo', '2–3 mo'], ['Screening / in-principle', '1–2 mo', '1–2 mo', '1–2 mo', '1–2 mo'], ['Detailed feasibility', '6–9 mo', '3–6 mo', '3–6 mo', '3–6 mo'], ['Structuring', '3–4 mo', '2–3 mo', '2–3 mo', '2–3 mo'], ['Procurement', '6–9 mo', '6–8 mo', 'n/a', 'n/a'], ['PDA / PIA negotiation', '2–3 mo', '2–3 mo', '3–4 mo', '2–3 mo'], ['Board approval', '1–2 mo', '1–2 mo', '1–2 mo', '1–2 mo'], ['Financial close', '12–24 mo', '12–24 mo', '12–24 mo', '6–12 mo']];
    return head(t('nav.invest.routes', 'Investment routes'), 'How projects come to the Investment Board, and indicative timelines (IBN Master Manual, Table 2).', [{ label: 'Invest in Nepal' }, { label: 'Investment routes' }]) +
      '<div class="container"><div class="grid grid-4">' + [['handshake', 'PPP — solicited', 'Projects identified by government, procured competitively (EOI → RFQ → RFP).'], ['lightbulb', 'PPP — unsolicited', 'Proposals from investors, tested through the Swiss Challenge.'], ['messages-square', 'PPP — direct negotiation', 'After failed tenders, or for innovative or national-priority projects.'], ['briefcase-business', 'Private investment', 'Private projects above NPR 6 billion; Project Investment Agreement with IBN.']].map(function (x) { return '<div class="card card-pad"><span class="t-icon">' + icon(x[0]) + '</span><h4 class="mt-2">' + x[1] + '</h4><p class="text-sm text-2 mb-0">' + x[2] + '</p></div>'; }).join('') + '</div>' +
      '<div class="card mt-4"><div class="card-head"><h3>Indicative timelines</h3></div><table class="table"><thead><tr><th>Step</th><th>Solicited</th><th>Unsolicited</th><th>Direct negotiation</th><th>Private investment</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return i ? '<td>' + c + '</td>' : '<td><b>' + c + '</b></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>';
  });

  /* ---------------- Track an application (public) ---------------- */
  page('TRACK', '/track', 'Track an application', function (ctx) {
    var id = (ctx.query.id || '').trim().toUpperCase(), a = id && O.engine.app(O.store.get(), id);
    return head(t('nav.services.track', 'Track an application'), 'Enter your application number. For details and documents, log in.') +
      '<div class="container" style="max-width:820px"><form class="hero-search" data-track style="margin-top:0">' + icon('search') + '<input placeholder="e.g. NSWIIF-2026-004812" value="' + esc(id) + '"><button class="btn btn-primary">Track</button></form>' +
      (id ? (a ? '<div class="card card-pad mt-4"><div class="row row-between"><div><b>' + a.id + '</b><div class="text-sm text-2">' + esc(O.service(a.serviceId).name) + ' · ' + esc(O.agency(a.agency).name) + '</div></div>' + ui.statusChip(a.status) + '</div><div class="mt-4">' + ui.timeClock(a.clock) + '</div><p class="text-xs text-muted mt-4 mb-0">' + icon('lock', 'ic-sm') + ' Business name and documents are shown only after you log in.</p></div>'
        : '<div class="card mt-4">' + ui.empty({ icon: 'search-x', title: 'No application with that number', text: 'Check the number on your acknowledgement, or ask the assistant.' }) + '</div>') : '') + '</div>';
  }, { mount: function (ctx, root) { var f = O.$('[data-track]', root); f.addEventListener('submit', function (e) { e.preventDefault(); O.go('/track?id=' + encodeURIComponent(O.$('input', f).value)); }); } });

  /* ---------------- Simple pages ---------------- */
  page('CONTACT', '/contact', 'Contact', function () { return O.screenDef('M1-08').render({}); });
  page('NEWS', '/news', 'News and notices', function () {
    return head(t('home.news', 'News and notices')) + '<div class="container"><div class="card">' + (O.cms ? O.cms.published('notices').map(function (x) { return { date: x.date, tag: x.tag, title: x.title, href: x.href, source: x.source, body: x.en }; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }) : (O.data.NEWS || [])).map(function (n) { return '<div class="notif"><span class="ni">' + icon('newspaper') + '</span><span class="grow"><b>' + esc(n.title) + '</b><br><span class="text-xs text-muted">' + O.fmt.date(n.date) + ' (about) · ' + esc(n.source) + '</span></span><a class="btn btn-ghost btn-sm" href="' + n.href + '" target="_blank" rel="noopener">' + icon('external-link', 'ic-sm') + 'Open</a></div>'; }).join('') + '</div><p class="text-xs text-muted mt-2">Notices of the Department of Industry (doind.gov.np), shown as examples until Invest Nepal supplies its own.</p></div>';
  });
  page('PRIVACY', '/privacy', 'Privacy notice', function () { return head(t('f.privacy', 'Privacy notice')) + '<div class="container"><div class="card card-pad"><p>We collect only the data needed to deliver NSWIIF services, keep it in Nepal, share it with agencies only for processing your applications or with your consent, and record every access in an audit log. You can see and withdraw optional consents in your account.</p><h4>What we collect</h4><p>Identity and contact details, business records, documents you upload or authorise us to fetch from agency systems, payments, and how you use the portal.</p><h4>How we use it</h4><p>Only to process your applications, send notifications, improve services and meet legal duties. Agencies receive only what they need for your application.</p><h4>Your rights</h4><p>See your data, correct it, download it, and withdraw optional consents in your account. Contact the NSWIIF for any request.</p><p class="text-xs text-muted"><span class="tag">Draft — for legal review</span> Generic text prepared for the demonstration.</p></div></div>'; });
  page('TERMS', '/terms', 'Terms of use', function () { return head(t('f.terms', 'Terms of use')) + '<div class="container"><div class="card card-pad"><p>By using the NSWIIF you agree to give true information, to keep your login and one-time passwords private, and to use the portal only for lawful investment purposes.</p><p>Decisions are made by the responsible agency under its law; the time standards are service targets, not legal deadlines. Documents issued through the portal carry a digital signature and can be verified at the verification page.</p><p>The portal may change or be unavailable for maintenance. Nepali law applies.</p><p class="text-xs text-muted"><span class="tag">Draft — for legal review</span> Generic text prepared for the demonstration.</p></div></div>'; });
  page('DISCLAIMER', '/disclaimer', 'Assumptions and sources', function () {
    var A = [['Forest land use time standard', 'No published time standard: the hydropower clearances register shows "No time limit"; the clock counts days without a target.'],
      ['Hydropower clearances register', '19 clearances from the energy as-is register (study p. 21). Where it differs from the SoP or Annexes, the register is used: generation licence 120 days and up to 50 years (SoP: 90 days, 30 years for BOOT), survey licence up to 5 years (SoP: 2 years), survey licence issued by DoED (Master Manual: Invest Nepal under the PPP Act route).'],
      ['Paper offices', 'Offices that still work on paper or in person are an offline office register; the Case Manager carries the file. SEBON local-share IPO, CFUG consent, DNPWC buffer-zone use and ERC tariff consent are in no project document — taken from the register and public sources.'],
      ['Invest Nepal desk', 'Investment and FDI approval for projects above NPR 6 bn or 200 MW is shown as an Invest Nepal desk in the agency workspace (not one of the 14 organisations).'],
      ['Industry renewal', 'No fee and 1-year validity assumed — the SoP lists the service but no fee or validity.'],
      ['Inspection checklists', 'Assumed from the Labour Act 2074, Environment Protection Rules 2077 and the Industrial Enterprises Act 2076; no official checklists were published.'],
      ['Fees', 'Only the business visa fee, land lease application fee and the refundable FDI deposit are documented. Other amounts are illustrative.'],
      ['Compliance calendar dates', 'Tax dates come from secondary sources and must be confirmed with the Inland Revenue Department and the Office of the Company Registrar.'],
      ['Helpdesk hours', 'Aligned with office hours; assumed.'],
      ['Vision and mission, privacy notice, terms of use', 'Drafts adapted for the demonstration, for approval.'],
      ['Open data licence', 'Creative Commons Attribution 4.0 assumed.'],
      ['Hotel licence', 'The Department of Tourism is not an NSWIIF agency; the licence is shown as facilitated by the NSWIIF.'],
      ['Project portfolio, land bank, opportunities', 'Illustrative: names, places and figures are invented; map lines are indicative.'],
      ['Performance figures', 'Illustrative until Invest Nepal supplies real figures.'],
      ['People and companies', 'All names of people and companies are fictional.'],
      ['Integrations', 'Links to government systems (Nagarik App, connectIPS, CAMIS, IRD, NRB, NNSW, WhatsApp) are simulated.']];
    var S = [['NSWIIF SoP and Annexes (draft, Aug 2025)', 'Time standards, documents, processes'], ['Investor Services in Nepal: From Many Doors to One Front Door, p. 21', 'Hydropower clearances register (tier, authority, law, channel, time, fee, documents, validity)'], ['IBN Master Manual', 'Committees, monitoring and reporting'], ['Industrial Enterprises Act 2076, ss.24–25', 'Incentive rates'], ['doind.gov.np', 'FAQs, repatriation and visa documents, post-registration changes, laws, notices'], ['Environment Protection Rules 2077 (as reported)', 'Hotel IEE/EIA thresholds']];
    return head('Assumptions and sources', 'What this demonstration assumes where no official information was available, and where the rest comes from.') +
      '<div class="container grid grid-2" style="align-items:start"><div class="card card-pad"><h3>Assumed for demonstration</h3>' + A.map(function (x) { return '<div class="note-row">' + icon('info', 'ic-sm') + '<span><b>' + esc(x[0]) + '</b><br><span class="text-sm text-2">' + esc(x[1]) + '</span></span></div>'; }).join('') + '</div>' +
      '<div class="card card-pad"><h3>Sources</h3>' + S.map(function (x) { return '<div class="note-row">' + icon('book-open', 'ic-sm') + '<span><b>' + esc(x[0]) + '</b><br><span class="text-sm text-2">' + esc(x[1]) + '</span></span></div>'; }).join('') + '<p class="text-xs text-muted mt-2 mb-0">Last reviewed 29 November 2026.</p></div></div>';
  });
  page('LINKS', '/links', 'Useful links', function () { return head(t('f.links', 'Useful links')) + '<div class="container"><div class="card card-pad">' + ui.alert('info', 'External links', 'In the live portal these open the official websites. They are disabled in this offline demonstration.') + '</div></div>'; });
  page('SITEMAP', '/sitemap', 'Site map', function () {
    return head(t('f.sitemap', 'Site map')) + '<div class="container grid grid-3">' + O.shell.PUBLIC_NAV.map(function (n) { return '<div class="card card-pad"><h4>' + esc(t(n.key, n.label)) + '</h4>' + (n.children || [n]).map(function (c) { return '<a class="note-row" href="' + c.href + '">' + icon('chevron-right', 'ic-sm') + esc(t(c.key, c.label)) + '</a>'; }).join('') + '</div>'; }).join('') + '</div>';
  });
})(window.OSSC);
