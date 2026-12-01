/* =====================================================================
   iPhone app — home (round 0 starter). The app adapts to the persona:
   investor companion app, or the inspection app for inspectors.
   Full app screens arrive in rounds 1–2.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui;

  var INVESTOR_TABS = [
    { key: 'home', href: '#/app', icon: 'house', label: 'Home' },
    { key: 'apps', href: '#/M9-02', icon: 'files', label: 'Applications' },
    { key: 'locker', href: '#/M6-01', icon: 'folder-lock', label: 'Locker' },
    { key: 'msg', href: '#/M10-01', icon: 'message-square', label: 'Messages' },
    { key: 'more', href: '#/more', icon: 'ellipsis', label: 'More' }
  ];
  var INSPECTOR_TABS = [
    { key: 'home', href: '#/app', icon: 'calendar-check', label: 'Today' },
    { key: 'map', href: '#/M12-02', icon: 'map', label: 'Map' },
    { key: 'sync', href: '#/sync', icon: 'refresh-cw', label: 'Sync' },
    { key: 'more', href: '#/more', icon: 'ellipsis', label: 'More' },
    { key: 'me', href: '#/me', icon: 'circle-user-round', label: 'Me' }
  ];
  O.m.INVESTOR_TABS = INVESTOR_TABS;
  O.m.INSPECTOR_TABS = INSPECTOR_TABS;

  function signedOut() {
    return O.m.header('NSWIIF', 'National Single Window for Industry and Investment Facilitation') + O.m.body(
      '<div class="m-card text-center" style="padding:28px 18px"><img src="assets/emblem.png" alt="" style="width:76px"><h3 class="mt-4">Welcome</h3><p class="text-2">Track applications, answer queries and keep your documents with you.</p>' +
      '<button class="btn btn-primary btn-block btn-lg" data-open-demobar>' + icon('log-in') + 'Log in (choose persona)</button></div>');
  }

  function investorHome(p, s) {
    var mine = s.applications.filter(function (a) { return (p.businesses || []).indexOf(a.businessId) > -1; });
    var action = mine.filter(function (a) { return a.status === 'query'; }).length;
    var unread = O.notify.unreadCount(s, p);
    var biz = O.business();
    return O.m.header('Namaste, ' + p.name.split(' ')[0], biz ? biz.name : '', '<a class="mh-btn" href="#/M10-01">' + icon('bell') + '</a>') +
      O.m.body(
        (action ? '<div class="m-card" style="border-left:4px solid var(--accent)"><b>' + icon('triangle-alert', 'ic-sm') + ' Action needed</b><p class="text-sm text-2 mb-0">' + action + ' query waiting for your reply</p></div>' : '') +
        '<div class="m-section-title">My applications</div>' +
        (mine.length ? '<div class="m-list">' + mine.slice(0, 5).map(function (a) {
          var svc = O.service(a.serviceId) || {};
          return '<a href="#/M9-03/' + a.id + '"><span class="grow"><b class="truncate" style="display:block">' + esc(svc.name) + '</b><span class="text-xs text-muted">' + a.id + '</span><div class="mt-2">' + ui.statusChip(a.status) + '</div></span>' + icon('chevron-right') + '</a>';
        }).join('') + '</div>' : '<div class="m-card">' + ui.empty({ icon: 'route', title: 'No applications yet', text: 'Start with Know Your Approvals.' }) + '</div>') +
        '<div class="m-section-title">Quick actions</div><div class="m-list">' +
          '<a href="#/M2-01">' + icon('sparkles') + '<span class="grow">Know Your Approvals</span>' + icon('chevron-right') + '</a>' +
          '<a href="#/M6-03">' + icon('camera') + '<span class="grow">Scan a document to the locker</span>' + icon('chevron-right') + '</a>' +
          '<a href="#/M3-02">' + icon('bot') + '<span class="grow">Ask the assistant</span>' + icon('chevron-right') + '</a></div>'
      ) + O.m.tabbar(INVESTOR_TABS.map(function (t) { return t.key === 'msg' ? Object.assign({ badge: unread }, t) : t; }), 'home');
  }

  function inspectorHome(p) {
    return O.m.header("Today's inspections", p.name + ' · ' + O.agency(p.agency).short, '<span class="mh-btn">' + icon('wifi-off') + '</span>') +
      O.m.body('<div class="m-card">' + ui.empty({ icon: 'clipboard-check', title: 'Inspection app', text: 'Joint inspection checklists, geo-tagged photos and sign-off are built in round 2 (journey C).' }) + '</div>') +
      O.m.tabbar(INSPECTOR_TABS, 'home');
  }

  O.screen({
    id: 'MOB-HOME', route: '/app', area: 'mobile', title: 'App home', lightStatus: true,
    mount: function (ctx, root) { var p = ctx.persona; if (p && p.role === 'agency' && O.screenDef('M12-02')) O.screenDef('M12-02').mount(ctx, root); },
    render: function (ctx) {
      var p = ctx.persona, s = ctx.state;
      if (!s.session.loggedIn || !p) return signedOut();
      if (p.role === 'agency') return O.screenDef('M12-02') ? O.screenDef('M12-02').render(ctx) : inspectorHome(p);
      if (p.role === 'investor') return investorHome(p, s);
      return O.m.header('NSWIIF', p.name) + O.m.body('<div class="m-card">' + ui.empty({ icon: 'smartphone', title: 'Not a mobile persona', text: p.name + ' works on the ' + (p.device === 'tablet' ? 'iPad' : 'web') + ' view. Choose an investor or the inspector in the demo bar.' }) + '</div>');
    }
  });
})(window.OSSC);
