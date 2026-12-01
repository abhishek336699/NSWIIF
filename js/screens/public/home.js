/* =====================================================================
   M1-01 Home page (public, bilingual)
   Brief: search "What do you want to do?", entry tiles, KYA call-to-action,
   headline numbers from the public dashboard, news and notices.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, t = function (k, e) { return O.t(k, e); };

  var TILES = [
    { key: 'start', icon: 'rocket', title: 'Start a business', text: 'Register a company, PAN and industry in one application', href: '#/M2-01' },
    { key: 'approvals', icon: 'list-checks', title: 'Get approvals', text: 'Find which approvals your project needs, in what order', href: '#/M2-01' },
    { key: 'foreign', icon: 'globe', title: 'Invest as a foreigner', text: 'FDI approval, recording, visas and repatriation', href: '#/M1-03?investor=foreign' },
    { key: 'renew', icon: 'refresh-cw', title: 'Renew or change', text: 'Renewals, amendments, expansion and exit', href: '#/M1-03?stage=operation' },
    { key: 'track', icon: 'search-check', title: 'Track an application', text: 'See status, time clock and next step', href: '#/track' },
    { key: 'help', icon: 'life-buoy', title: 'Get help', text: 'Ask the assistant, call the helpline or visit the NSWIIF', href: '#/M1-08' }
  ];

  /* Notices of the Department of Industry (doind.gov.np, read 29 Nov 2026; dates approximate) — decision D6 */
  var NEWS = [
    { date: '2026-11-22', tag: 'Notice', title: 'Profiling of domestic raw material consumption industries', href: 'https://www.doind.gov.np/detail/369', source: 'Department of Industry' },
    { date: '2026-11-15', tag: 'News', title: 'Monthly report of foreign direct investment approval — Kartik 2083', href: 'https://www.doind.gov.np/detail/367', source: 'Department of Industry' },
    { date: '2026-11-08', tag: 'News', title: 'First quarterly report, fiscal year 2083/84', href: 'https://www.doind.gov.np/detail/365', source: 'Department of Industry' },
    { date: '2026-10-30', tag: 'Notice', title: 'Urgent notice: industries must not discharge wastewater into rivers', href: 'https://www.doind.gov.np/detail/364', source: 'Department of Industry' },
    { date: '2026-10-28', tag: 'News', title: 'Monthly report of foreign direct investment approval — Ashwin 2083', href: 'https://www.doind.gov.np/detail/363', source: 'Department of Industry' }
  ];
  O.data.NEWS = NEWS;

  O.screen({
    id: 'M1-01', route: '/home', aliases: ['/'], area: 'public', title: 'Home',
    render: function () {
      var tiles = TILES.map(function (x) {
        return '<a class="card card-link tile" href="' + x.href + '"><span class="t-icon">' + icon(x.icon) + '</span><span><h4>' + esc(t('home.tile.' + x.key, x.title)) + '</h4><p>' + esc(t('home.tile.' + x.key + '.t', x.text)) + '</p></span></a>';
      }).join('');

      var numbers = [
        { v: '1,284', k: 'home.n.apps', l: 'Applications received this year' },
        { v: '91%', k: 'home.n.sla', l: 'Decided within the time standard' },
        { v: '9.5', k: 'home.n.median', l: 'Median days to decision' },
        { v: 'NPR 412 bn', k: 'home.n.inv', l: 'Investment committed' }
      ].map(function (n) {
        return '<div class="hn"><b>' + n.v + '</b><span>' + esc(t(n.k, n.l)) + '</span></div>';
      }).join('');

      var news = (O.cms ? O.cms.published('notices').map(function (x) { return { date: x.date, tag: x.tag, title: O.i18n && O.i18n.active() && x.titleNe ? x.titleNe : x.title, href: x.href, source: x.source }; }) : NEWS).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 5).map(function (n) {
        return '<li><span class="nd"><b>' + O.parseDate(n.date).getDate() + '</b>' + O.fmt.date(n.date).split(' ')[1] + '</span><span class="grow"><span class="tag">' + esc(t('home.tag.' + n.tag.toLowerCase(), n.tag)) + '</span><a href="' + n.href + '" target="_blank" rel="noopener" class="nt">' + esc(n.title) + '</a><span class="text-xs text-muted"> · ' + esc(n.source) + '</span></span></li>';
      }).join('');

      return '' +
      '<section class="hero"><div class="container hero-in">' +
        '<div class="hero-copy">' +
          '<h1>' + esc(O.cms ? O.cms.text('home.hero.title', t('home.hero.title', 'One front door for investing in Nepal')) : t('home.hero.title', 'One front door for investing in Nepal')) + '</h1>' +
          '<p class="lead">' + esc(O.cms ? O.cms.text('home.hero.lead', t('home.hero.lead', 'One account, one application form, one payment and one place to track every approval across 14 government agencies.')) : t('home.hero.lead', 'One account, one application form, one payment and one place to track every approval across 14 government agencies.')) + '</p>' +
          '<form class="hero-search" data-hero-search>' + icon('search') +
            '<input placeholder="' + esc(t('home.hero.search', 'What do you want to do? e.g. "open a hotel", "work permit", "FDI approval"')) + '">' +
            '<button class="btn btn-accent" type="submit">' + esc(t('home.hero.go', 'Search')) + '</button></form>' +
          '<div class="hero-pop">' + esc(t('home.hero.popular', 'Popular:')) + ' <a href="#/M1-04/OCR-REG">' + esc(t('home.pop.company', 'Company registration')) + '</a><a href="#/M1-04/DOI-FDI">' + esc(t('home.pop.fdi', 'FDI approval')) + '</a><a href="#/M1-04/DOLOS-WP">' + esc(t('home.pop.wp', 'Work permit')) + '</a><a href="#/M1-04/IRD-PAN">PAN</a></div>' +
        '</div>' +
        '<div class="hero-kya card">' +
          '<span class="t-icon" style="width:52px;height:52px">' + icon('sparkles', 'ic-lg') + '</span>' +
          '<h3>' + esc(t('home.kya.title', 'Know Your Approvals')) + '</h3>' +
          '<p>' + esc(t('home.kya.text', 'Answer a few simple questions about your project. In about five minutes you get the list of approvals, the order, the time and the fees.')) + '</p>' +
          '<a class="btn btn-primary btn-lg btn-block" href="#/M2-01">' + icon('play') + esc(t('home.kya.cta', 'Start Know Your Approvals')) + '</a>' +
          '<p class="text-xs text-muted mt-2 mb-0">' + icon('info', 'ic-sm') + ' ' + esc(t('home.kya.note', 'Indicative. The agency confirms the final list.')) + '</p>' +
        '</div>' +
      '</div></section>' +

      '<section class="section"><div class="container">' +
        '<div class="section-title"><h2>' + esc(t('home.tiles.title', 'What would you like to do?')) + '</h2></div>' +
        '<div class="grid grid-3">' + tiles + '</div>' +
      '</div></section>' +

      '<section class="home-numbers"><div class="container">' +
        '<div class="section-title"><h2>' + esc(t('home.n.title', 'How the single window is performing')) + '</h2>' +
        '<a class="btn btn-secondary btn-sm" href="#/M16-01">' + icon('chart-line', 'ic-sm') + esc(t('home.n.more', 'Open the public dashboard')) + '</a></div>' +
        '<div class="hn-grid">' + numbers + '</div>' +
        '<p class="text-xs mt-4 mb-0 text-muted">' + icon('info', 'ic-sm') + ' ' + esc(t('home.n.note', 'Illustrative figures for the demonstration.')) + '</p>' +
      '</div></section>' +

      '<section class="section"><div class="container grid grid-2" style="grid-template-columns:1.4fr 1fr">' +
        '<div class="card"><div class="card-head"><h3>' + esc(t('home.news', 'News and notices')) + '</h3><a href="#/news" class="text-sm">' + esc(t('home.all', 'View all')) + '</a></div>' +
          '<ul class="news-list">' + news + '</ul><div class="card-foot text-xs text-muted">Source: Department of Industry (doind.gov.np) · <a href="#/news">All notices</a></div></div>' +
        '<div class="card card-pad">' +
          '<h3>' + esc(t('home.agencies', '14 agencies, one window')) + '</h3>' +
          '<p class="text-2">' + esc(t('home.agencies.t', 'The NSWIIF brings the services of these agencies together. You see one simple view, whichever agency handles your application.')) + '</p>' +
          '<div class="agency-chips">' + O.data.agencies.filter(function (a) { return !a.extra; }).map(function (a) {
            return '<span class="chip chip-outline" title="' + esc(a.name) + '">' + esc(a.short) + '</span>';
          }).join('') + '</div>' +
          '<a class="btn btn-secondary mt-4" href="#/about/agencies">' + icon('building', 'ic-sm') + esc(t('home.agencies.cta', 'See participating agencies')) + '</a>' +
        '</div>' +
      '</div></section>';
    },
    mount: function (ctx, root) {
      var f = O.$('[data-hero-search]', root);
      if (f) f.addEventListener('submit', function (e) { e.preventDefault(); O.go('/search?q=' + encodeURIComponent(O.$('input', f).value)); });
    }
  });
})(window.OSSC);
