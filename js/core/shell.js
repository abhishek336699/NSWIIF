/* =====================================================================
   Page shells:
   - public / auth: government utility strip + blue masthead + nav + footer
   - investor / agency / oversight / admin: compact gov app bar + side menu
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, t = function (k, e) { return O.t(k, e); };

  /* Four demonstration profiles (spec §1) */
  O.data.ROLE_LABELS = { investor: 'Investor', agency: 'Agency', manager: 'NSWIIF Manager', admin: 'Administrator', casemanager: 'Case Manager' };
  O.data.AREA_LABELS = { investor: 'Investor workspace', agency: 'Agency workspace', manager: 'NSWIIF Manager workspace', admin: 'Administrator workspace', casemanager: 'Case Manager workspace' };

  /* ---------- Navigation definitions ---------- */
  var PUBLIC_NAV = [
    { key: 'nav.about', label: 'About NSWIIF', children: [
      { key: 'nav.about.ossc', label: 'About the NSWIIF', href: '#/about' },
      { key: 'nav.about.mandate', label: 'Mandate and legal basis', href: '#/about/mandate' },
      { key: 'nav.about.org', label: 'Organisation', href: '#/about/organisation' },
      { key: 'nav.about.agencies', label: 'Participating agencies', href: '#/about/agencies' },
      { key: 'nav.about.charter', label: 'Citizen charter', href: '#/M1-08' } ] },
    { key: 'nav.invest', label: 'Invest in Nepal', children: [
      { key: 'nav.invest.sectors', label: 'Priority sectors', href: '#/M1-02' },
      { key: 'nav.invest.routes', label: 'Investment routes (PPP and private)', href: '#/invest/routes' },
      { key: 'nav.invest.incentives', label: 'Incentives and facilities', href: '#/M1-06' },
      { key: 'nav.invest.opps', label: 'Opportunities and land bank', href: '#/M1-07' } ] },
    { key: 'nav.services', label: 'Services', children: [
      { key: 'nav.services.kya', label: 'Know Your Approvals', href: '#/M2-01' },
      { key: 'nav.services.catalogue', label: 'Service catalogue', href: '#/M1-03' },
      { key: 'nav.services.track', label: 'Track an application', href: '#/track' },
      { key: 'nav.services.grievance', label: 'Raise a grievance', href: '#/M13-01' } ] },
    { key: 'nav.laws', label: 'Acts and policies', href: '#/M1-05' },
    { key: 'nav.dashboard', label: 'Performance dashboard', href: '#/M16-01' },
    { key: 'nav.help', label: 'Help', children: [
      { key: 'nav.help.faq', label: 'FAQs', href: '#/M1-08' },
      { key: 'nav.help.contact', label: 'Contact us', href: '#/contact' } ] }
  ];

  var APP_NAV = {
    investor: [
      { label: 'Overview', items: [
        { icon: 'layout-dashboard', label: 'Dashboard', href: '#/M9-01', task: '*' },
        { icon: 'files', label: 'My applications', href: '#/M9-02', count: 'apps', task: 'apps' },
        { icon: 'route', label: 'My plans (KYA)', href: '#/M9-04' } ] },
      { label: 'Apply', items: [
        { icon: 'square-pen', label: 'Apply (CAF)', href: '#/M7-01' },
        { icon: 'building-2', label: 'Business profile', href: '#/M5-01' },
        { icon: 'folder-lock', label: 'Entity Locker', href: '#/M6-01' },
        { icon: 'wallet', label: 'Payments', href: '#/M8-05' } ] },
      { label: 'Stay on track', items: [
        { icon: 'bell', label: 'Messages and alerts', href: '#/M10-01', count: 'unread' },
        { icon: 'calendar-days', label: 'Compliance calendar', href: '#/M14-01' },
        { icon: 'hard-hat', label: 'Project progress', href: '#/M15-03' },
        { icon: 'megaphone', label: 'Grievances', href: '#/M13-02', task: 'grievances' },
        { icon: 'handshake', label: 'Aftercare', href: '#/M14-07', task: 'aftercare' },
        { icon: 'shield-check', label: 'Account and security', href: '#/M4-06' } ] }
    ],
    agency: [
      { label: 'My work', items: [
        { icon: 'layout-dashboard', label: 'Agency dashboard', href: '#/M11-01', task: '*' },
        { icon: 'list-checks', label: 'Application work queue', href: '#/M11-02', count: 'queue', task: 'queue' },
        { icon: 'file-check-2', label: 'Process application', href: '#/M11-04' },
        { icon: 'bell', label: 'Queries and notifications', href: '#/M10-01', count: 'unread' } ] },
      { label: 'Coordination', items: [
        { icon: 'messages-square', label: 'Inter-agency consultation', href: '#/M11-07', task: 'consult' },
        { icon: 'calendar-clock', label: 'Inspections', href: '#/M12-01', task: 'inspections' },
        { icon: 'user-round-plus', label: 'Assisted mode', href: '#/M11-08' } ] }
    ],
    manager: [
      { label: 'Single window', items: [
        { icon: 'layout-dashboard', label: 'Single window overview', href: '#/manager', task: '*' },
        { icon: 'file-search', label: 'Case search', href: '#/case' },
        { icon: 'files', label: 'All applications', href: '#/M11-02', count: 'queue' },
        { icon: 'headset', label: 'Helpdesk and grievances', href: '#/M13-04', task: 'grievances' },
        { icon: 'handshake', label: 'Aftercare requests', href: '#/manager?tab=aftercare', task: 'aftercare' },
        { icon: 'calendar-clock', label: 'Inspection register', href: '#/M12-01', task: 'inspections' },
        { icon: 'scale', label: 'Payment reconciliation', href: '#/M8-06' } ] },
      { label: 'Oversight and monitoring', items: [
        { icon: 'chart-column', label: 'MIS dashboard', href: '#/M17-01' },
        { icon: 'hourglass', label: 'Time and bottlenecks', href: '#/M17-02' },
        { icon: 'users', label: 'Workload', href: '#/M17-03' },
        { icon: 'gauge', label: 'Quality', href: '#/M17-04' },
        { icon: 'briefcase-business', label: 'Project portfolio', href: '#/M15-01' },
        { icon: 'siren', label: 'Issue escalation', href: '#/M15-04', task: 'escalation' },
        { icon: 'file-chart-column', label: 'Report builder', href: '#/M17-06' } ] }
    ],
    /* Brief 2 §10: Case Manager — assisted investor services for the assigned cases */
    casemanager: [
      { label: 'My work', items: [
        { icon: 'layout-dashboard', label: 'Dashboard', href: '#/cm', task: '*' },
        { icon: 'briefcase-business', label: 'My cases', href: '#/cm/cases', task: '*' },
        { icon: 'handshake', label: 'Aftercare requests', href: '#/cm/aftercare', task: 'aftercare' },
        { icon: 'truck', label: 'Offline coordination', href: '#/cm/offline', task: 'offline' },
        { icon: 'siren', label: 'Issue escalation (L1)', href: '#/M15-04?lvl=1', task: 'escalation' } ] },
      { label: 'Active case', items: [
        { icon: 'panel-top-open', label: 'Case overview', href: '#/cm/case' },
        { icon: 'files', label: 'Applications', href: '#/M9-02', task: 'apps' },
        { icon: 'square-pen', label: 'Apply for a service', href: '#/M7-01' },
        { icon: 'folder-lock', label: 'Documents', href: '#/M6-01' },
        { icon: 'calendar-days', label: 'Compliance', href: '#/M14-01' },
        { icon: 'wallet', label: 'Payments', href: '#/M8-05' },
        { icon: 'megaphone', label: 'Grievances', href: '#/M13-02' },
        { icon: 'calendar-check', label: 'Inspections', href: '#/cm/case?sec=inspections' },
        { icon: 'history', label: 'Activity history', href: '#/cm/history' } ] }
    ],
    admin: [
      { label: 'People and structure', items: [
        { icon: 'users', label: 'Users and roles', href: '#/M18-01' },
        { icon: 'network', label: 'Organisation set-up', href: '#/M18-02' } ] },
      { label: 'Services and rules', items: [
        { icon: 'library', label: 'Service catalogue', href: '#/M18-03' },
        { icon: 'workflow', label: 'Workflow designer', href: '#/M18-04' },
        { icon: 'scale', label: 'Rule management', href: '#/M18-05' },
        { icon: 'text-cursor-input', label: 'Form builder', href: '#/M18-06' },
        { icon: 'file-code-2', label: 'Templates', href: '#/M18-07' } ] },
      { label: 'Platform', items: [
        { icon: 'newspaper', label: 'Content management', href: '#/M18-08' },
        { icon: 'database', label: 'Master data', href: '#/M18-09' },
        { icon: 'plug-zap', label: 'Integration monitor', href: '#/M18-10' } ] }
        /* Audit logs (M18-11) hidden for this demonstration (brief 2 §26); audit recording continues */
    ]
  };
  /* Roles that share a workspace layout */
  var AREA_FOR_ROLE = { investor: 'investor', agency: 'agency', manager: 'manager', admin: 'admin', casemanager: 'casemanager' };
  O.shell = { PUBLIC_NAV: PUBLIC_NAV, APP_NAV: APP_NAV, AREA_FOR_ROLE: AREA_FOR_ROLE };

  /* ---------- Public header ---------- */
  function utilityStrip(isPublic) {
    var p = O.persona();
    var s = O.store.get();
    var login = s.session.loggedIn && p
      ? '<a class="btn-login" href="' + homeFor(p) + '">' + icon('layout-dashboard', 'ic-sm') + esc(t('u.workspace', 'My workspace')) + '</a>'
      : '<a class="btn-login" href="#/M4-05">' + icon('log-in', 'ic-sm') + esc(t('u.login', 'Log in')) + '</a>';
    return '<div class="gov-utility"><div class="container">' +
      '<div class="u-left"><span class="hide-sm">' + icon('phone', 'ic-sm') + ' ' + esc(t('u.helpline', 'Investor helpline')) + ': <b>+977 00000-00000</b></span>' +
      '<span class="u-sep hide-sm"></span><span class="hide-sm">' + icon('mail', 'ic-sm') + ' nswiif@demo.ibn.gov.np</span></div>' +
      '<div class="u-right">' + O.fontsize.control() + (isPublic ? O.i18n.control() : '') + login + '</div>' +
      '</div></div>';
  }

  function masthead() {
    var today = O.store.today();
    var ne = O.i18n.active();
    return '<div class="gov-masthead"><div class="container">' +
      '<a class="brand" href="#/home"><img src="assets/emblem.png" alt="Emblem of Nepal">' +
      '<span class="b-lines"><span class="b-gov">' + (ne ? 'नेपाल सरकार' : 'नेपाल सरकार · Government of Nepal') + '</span>' +
      '<span class="b-office">' + esc(t('brand.office', 'Invest Nepal')) + '</span>' +
      '<span class="b-unit">' + esc(t('brand.unit', 'National Single Window for Industry and Investment Facilitation')) + '</span></span></a>' +
      '<div class="mast-right"><span class="mast-tag">' + esc(t('brand.tag', 'Invest in Nepal')) + '</span>' +
      '<div class="mast-date"><div class="bs">' + esc(O.fmt.bs(today, ne ? 'ne' : 'en')) + (ne ? '' : ' BS') + '</div><div>' + O.fmt.date(today) + ' AD</div></div>' +
      '<img class="mast-flag" src="assets/flag.svg" alt="Flag of Nepal"></div>' +
      '</div></div>';
  }

  function publicNav(def) {
    var path = (O.router.current() || {}).path || '';
    var items = PUBLIC_NAV.map(function (n) {
      var active = n.href && path && ('#' + path) === n.href;
      if (!n.children) return '<li class="' + (active ? 'active' : '') + '"><a href="' + n.href + '">' + esc(t(n.key, n.label)) + '</a></li>';
      return '<li><a href="' + n.children[0].href + '">' + esc(t(n.key, n.label)) + icon('chevron-down', 'ic-sm') + '</a><div class="dd">' +
        n.children.map(function (c) { return '<a href="' + c.href + '">' + esc(t(c.key, c.label)) + '</a>'; }).join('') + '</div></li>';
    }).join('');
    return '<nav class="gov-nav"><div class="container" style="position:relative">' +
      '<button class="nav-toggle" data-nav-toggle title="Menu">' + icon('menu') + '</button>' +
      '<ul class="nav-menu"><li class="' + (def.id === 'M1-01' ? 'active' : '') + '"><a href="#/home" title="Home">' + icon('house') + '</a></li>' + items + '</ul>' +
      '<form class="nav-search" data-search><input type="search" placeholder="' + esc(t('nav.search', 'Search services, laws, FAQs…')) + '"><button type="submit" title="Search">' + icon('search') + '</button></form>' +
      '</div></nav>';
  }

  function footer() {
    var today = O.store.today();
    return '<footer class="gov-footer"><div class="container">' +
      '<div class="footer-grid">' +
        '<div><div class="footer-brand"><img src="assets/emblem.png" alt=""><div class="fb-lines"><div>' + esc(O.i18n.active() ? 'नेपाल सरकार' : 'Government of Nepal') + '</div>' +
        '<div class="fb-office">' + esc(t('brand.office', 'Invest Nepal')) + '</div><div>' + esc(t('brand.unit', 'National Single Window for Industry and Investment Facilitation')) + '</div></div></div>' +
        '<p class="mt-4 text-sm">' + esc(t('f.address', 'Kathmandu, Nepal')) + '</p>' +
        '<p class="text-sm">' + icon('phone', 'ic-sm') + ' +977 00000-00000 &nbsp; ' + icon('mail', 'ic-sm') + ' nswiif@demo.ibn.gov.np</p></div>' +
        '<div><h4>' + esc(t('f.hours', 'Office hours')) + '</h4><dl class="footer-hours">' +
          '<dt>' + esc(t('f.winter', 'Winter (Kartik 16 – Magh 15)')) + '</dt><dd>' + esc(t('f.winter.t', 'Monday – Friday, 09:00 – 16:00')) + '</dd>' +
          '<dt>' + esc(t('f.summer', 'Summer (Magh 16 – Kartik 15)')) + '</dt><dd>' + esc(t('f.summer.t', 'Monday – Friday, 09:00 – 17:00')) + '</dd>' +
          '<dt>' + esc(t('f.online', 'Online services')) + '</dt><dd>' + esc(t('f.online.t', '24 × 7, with the AI assistant')) + '</dd></dl></div>' +
        '<div><h4>' + esc(t('f.services', 'Services')) + '</h4><ul>' +
          '<li><a href="#/M2-01">' + esc(t('nav.services.kya', 'Know Your Approvals')) + '</a></li>' +
          '<li><a href="#/M1-03">' + esc(t('nav.services.catalogue', 'Service catalogue')) + '</a></li>' +
          '<li><a href="#/track">' + esc(t('nav.services.track', 'Track an application')) + '</a></li>' +
          '<li><a href="#/M13-01">' + esc(t('nav.services.grievance', 'Raise a grievance')) + '</a></li>' +
          '<li><a href="#/M16-01">' + esc(t('nav.dashboard', 'Performance dashboard')) + '</a></li></ul></div>' +
        '<div><h4>' + esc(t('f.links', 'Useful links')) + '</h4><ul>' +
          '<li><a href="#/links">' + esc(t('f.l.gov', 'Government of Nepal portal')) + '</a></li>' +
          '<li><a href="#/links">' + esc(t('f.l.opmcm', 'Office of the Prime Minister and Council of Ministers')) + '</a></li>' +
          '<li><a href="#/links">' + esc(t('f.l.mof', 'Ministry of Finance')) + '</a></li>' +
          '<li><a href="#/links">' + esc(t('f.l.doi', 'Department of Industry')) + '</a></li>' +
          '<li><a href="#/links">' + esc(t('f.l.ocr', 'Office of the Company Registrar')) + '</a></li>' +
          '<li><a href="#/links">' + esc(t('f.l.nrb', 'Nepal Rastra Bank')) + '</a></li></ul></div>' +
      '</div>' +
      '<div class="footer-bottom"><div class="links"><a href="#/M1-08">' + esc(t('f.charter', 'Citizen charter')) + '</a><a href="#/privacy">' + esc(t('f.privacy', 'Privacy notice')) + '</a><a href="#/terms">' + esc(t('f.terms', 'Terms of use')) + '</a><a href="#/sitemap">' + esc(t('f.sitemap', 'Site map')) + '</a><a href="#/disclaimer">' + esc(t('f.disclaimer', 'Assumptions and sources')) + '</a></div>' +
      '<div>' + esc(t('f.updated', 'Last updated')) + ': ' + O.fmt.date(today) + ' · © ' + O.parseDate(today).getFullYear() + ' ' + esc(t('brand.office', 'Invest Nepal')) + ' · <span class="demo-ribbon">' + icon('flask-conical', 'ic-sm') + 'Demonstration prototype</span></div></div>' +
      '</div></footer>';
  }

  /* ---------- App (workspace) shell ---------- */
  function homeFor(p) {
    return { investor: '#/M9-01', agency: '#/M11-01', manager: '#/manager', admin: '#/M18-01', casemanager: '#/cm' }[p.role] || '#/home';
  }
  O.shell.homeFor = homeFor;

  function counts(key) {
    var s = O.store.get(), p = O.persona();
    if (!p) return '';
    if (key === 'unread') { var n = O.notify.unreadCount(s, p); return n ? n : ''; }
    if (key === 'apps') { return s.applications.filter(function (a) { return (p.businesses || []).indexOf(a.businessId) > -1; }).length || ''; }
    if (key === 'queue') { return s.applications.filter(function (a) { return (p.role === 'manager' || (a.agency === p.agency && !a.offline)) && O.workflow.isOpen(a.status); }).length || ''; }
    return '';
  }

  /* Agency workspace: one reusable workspace, switch participating organisation (spec §19.3) */
  function orgSwitcher() {
    var cur = O.store.get().session.orgId || 'DOI';
    return '<label class="org-switch" title="Participating organisation (demonstration: switch freely; production: authorised organisations only)">' + icon('building-2', 'ic-sm') +
      '<select data-org-switch>' + O.data.agencies.filter(function (a) { return !a.extra && a.active !== false; }).concat(O.HOST_DESK ? [O.HOST_DESK] : []).map(function (a) { return '<option value="' + a.id + '"' + (a.id === cur ? ' selected' : '') + '>' + esc(a.name) + ' (' + esc(a.short) + ')</option>'; }).join('') + '</select></label>';
  }

  function appShell(def, ctx, body) {
    var p = ctx.persona;
    var area = def.area;
    var groups = APP_NAV[area] || [];
    var path = '#' + ((O.router.current() || {}).path || '');
    var navHtml = groups.map(function (g) {
      return '<div class="sn-group"><div class="sn-label">' + esc(g.label) + '</div>' + g.items.map(function (it) {
        var active = path === it.href || ('#/' + def.id) === it.href;
        var c = it.count ? counts(it.count) : '';
        /* green ripple: this module holds work the signed-in stakeholder must do (brief 2 §3) */
        var tk = it.task && p && O.tasks ? O.tasks.count(ctx.state, p, it.task) : 0;
        return '<a href="' + it.href + '" class="' + (active ? 'active' : '') + '">' + icon(it.icon) + '<span>' + esc(it.label) + '</span>' + (tk ? O.ui.ripple(tk + ' action' + (tk > 1 ? 's' : '') + ' required') : '') + (c ? '<span class="sn-count">' + c + '</span>' : '') + '</a>';
      }).join('') + '</div>';
    }).join('');
    var unread = p ? O.notify.unreadCount(ctx.state, p) : 0;
    var biz = O.business();
    var roleLabel = p ? (O.data.ROLE_LABELS[p.role] || p.role) : 'Guest';
    var org = p ? (p.agency ? O.agency(p.agency).short : (biz ? biz.name : '')) : '';
    return '<div class="app" id="app-shell">' +
      '<div class="app-topstrip">' + utilityStrip(false) + '</div>' +
      '<header class="appbar">' +
        '<button class="ab-icon-btn ab-menu-btn" data-sidenav-toggle title="Menu">' + icon('menu') + '</button>' +
        '<a class="ab-brand" href="#/home"><img src="assets/emblem.png" alt=""><span class="ab-title"><b>NSWIIF</b><span>Invest Nepal</span></span></a>' +
        '<span class="ab-area">' + esc(O.data.AREA_LABELS[area] || '') + '</span>' + (area === 'agency' ? orgSwitcher() : '') +
        '<div class="ab-search">' + icon('search') + '<input placeholder="Search applications, businesses, services…"></div>' +
        '<div class="ab-actions">' +
          '<a class="ab-icon-btn" href="#/M10-01" title="Notifications">' + icon('bell') + (unread ? '<span class="ab-badge">' + unread + '</span>' : '') + '</a>' +
          '<a class="ab-icon-btn" href="#/M1-08" title="Help">' + icon('circle-help') + '</a>' +
          (p ? '<button class="ab-user" data-open-demobar title="Switch persona (demo)">' + O.ui.avatar(p.name, p.color) + '<span class="u-meta"><b>' + esc(p.name) + '</b><span>' + esc(roleLabel) + (org ? ' · ' + esc(org) : '') + '</span></span>' + icon('chevron-down', 'ic-sm') + '</button>' : '') +
        '</div>' +
      '</header>' +
      '<aside class="sidenav">' + navHtml + '</aside>' +
      '<main class="app-main" id="main">' + (area === 'casemanager' ? caseBar(ctx) : '') + body + '</main>' +
      '</div>';
  }

  /* Case Manager: the active case stays visible across every module until deliberately changed (brief 2 §10.4) */
  function caseBar(ctx) {
    var s = ctx.state, p = ctx.persona, c = p && p.activeCase && (s.cases || []).find(function (x) { return x.id === p.activeCase; });
    if (!c) return '<div class="case-bar none">' + icon('briefcase-business', 'ic-sm') + '<span class="grow">No case selected — choose the case you are working on.</span><a class="btn btn-primary btn-sm" href="#/cm/cases">Select a case</a></div>';
    var b = O.engine.caseBusiness(s, c), inv = O.engine.caseInvestor(s, c);
    return '<div class="case-bar">' + icon('briefcase-business', 'ic-sm') + '<span class="cb-label">Currently working on</span><b>' + esc(c.id) + '</b><span class="grow">' + esc(b.name) + ' · ' + esc(O.sector(b.sector).label) + ' · acting on behalf of investor ' + esc(inv.name) + '</span>' + (O.tasks.has(s, p, c.id) ? O.ui.ripple('Actions required on this case') : '') + '<a class="btn btn-secondary btn-sm" href="#/cm/cases" data-change-case>' + icon('repeat', 'ic-sm') + 'Change case</a></div>';
  }

  /* ---------- Public shell ---------- */
  function publicShell(def, ctx, body) {
    return '<div class="public">' + utilityStrip(true) + masthead() + publicNav(def) +
      '<main class="page" id="main">' + body + '</main>' + footer() + '</div>';
  }

  O.shell.wrap = function (def, ctx, body) {
    if (def.layout === 'bare') return body;
    if (def.area === 'public' || def.area === 'auth') return publicShell(def, ctx, body);
    return appShell(def, ctx, body);
  };

  O.shell.mount = function (def, ctx, root) {
    var nt = O.$('[data-nav-toggle]', root);
    if (nt) nt.addEventListener('click', function () { O.$('.gov-nav', root).classList.toggle('open'); });
    var st = O.$('[data-sidenav-toggle]', root);
    if (st) st.addEventListener('click', function () { O.$('#app-shell', root).classList.toggle('nav-open'); });
    var os = O.$('[data-org-switch]', root);
    if (os) os.addEventListener('change', function () { var v = os.value; O.store.update(function (s) { s.session.orgId = v; }, { action: 'Agency workspace switched organisation', target: v }); O.ui.toast('Switched to ' + O.agency(v).name, 'Dashboard, queue, checklists and consultations now show this organisation.', 'info'); O.router.refresh(); });
    var sf = O.$('[data-search]', root);
    if (sf) sf.addEventListener('submit', function (e) { e.preventDefault(); O.go('/search?q=' + encodeURIComponent(O.$('input', sf).value)); });
    if (O.demobar) O.demobar.ensure();
    if (O.chatbot) O.chatbot.ensure(def);
  };

  /* Standard workspace heading */
  O.shell.wsHead = function (title, lead, actions, crumbs) {
    return '<div class="ws-head"><div>' + (crumbs ? O.ui.breadcrumbs(crumbs) : '') + '<h1>' + esc(title) + '</h1>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + '</div>' +
      (actions ? '<div class="row">' + actions + '</div>' : '') + '</div>';
  };
  /* Standard public page heading */
  O.shell.pageHead = function (title, lead, crumbs) {
    return '<div class="page-head"><div class="container">' + (crumbs ? O.ui.breadcrumbs(crumbs) : '') + '<h1>' + esc(title) + '</h1>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + '</div></div>';
  };
})(window.OSSC);
