/* =====================================================================
   Hash router + screen registry.
   O.screen({ id:'M1-01', route:'/home', area:'public', roles:[...], title,
              crumbs:[...], render(ctx) → html, mount(ctx, root), keep:true })
   - Every screen is reachable by its Appendix A id (#/M1-01) and route.
   - area decides the layout: public | auth | investor | agency | oversight | admin
   - Screens not yet built show a "planned screen" page from the index.
   ===================================================================== */
(function (O) {
  'use strict';

  var defs = {};      // by id
  var routes = [];    // [{re, keys, def}]
  var current = null;

  O.screen = function (def) {
    defs[def.id] = def;
    [def.route].concat(def.aliases || []).forEach(function (r) {
      if (!r) return;
      var keys = [];
      var re = new RegExp('^' + r.replace(/\/:([a-zA-Z]+)/g, function (_, k) { keys.push(k); return '/([^/]+)'; }) + '$');
      routes.push({ re: re, keys: keys, def: def });
    });
  };
  O.screenDef = function (id) { return defs[id]; };
  O.isBuilt = function (id) { return !!defs[id]; };

  function parse() {
    var h = decodeURI(location.hash.replace(/^#/, '')) || (O.DEFAULT_ROUTE || '/home');
    var q = {};
    var qi = h.indexOf('?');
    if (qi > -1) { h.slice(qi + 1).split('&').forEach(function (kv) { var p = kv.split('='); q[p[0]] = decodeURIComponent(p[1] || ''); }); h = h.slice(0, qi); }
    return { path: h, query: q };
  }

  function match(path) {
    for (var i = 0; i < routes.length; i++) {
      var m = path.match(routes[i].re);
      if (m) { var params = {}; routes[i].keys.forEach(function (k, j) { params[k] = decodeURIComponent(m[j + 1]); }); return { def: routes[i].def, params: params }; }
    }
    var idm = path.match(/^\/(M\d{1,2}-\d{2})(?:\/(.*))?$/);
    if (idm && defs[idm[1]]) return { def: defs[idm[1]], params: { rest: idm[2] } };
    if (idm) return { def: plannedDef(idm[1]), params: {} };
    return { def: notFoundDef(), params: {} };
  }

  function plannedDef(id) {
    var s = (O.data.screens || []).find(function (x) { return x.id === id; }) || { id: id, title: id, area: 'public', round: '?' };
    return {
      id: id, area: s.area === 'auth' ? 'public' : s.area, title: s.title, planned: true,
      render: function () {
        return '<div class="card card-pad" style="max-width:760px;margin:40px auto">' +
          O.ui.empty({ icon: 'hammer', title: s.title + ' (' + id + ')', text: 'This screen is planned for build round ' + s.round + ' (' + (O.data.MODULES[s.module] || '') + ', ' + s.priority + ').',
            action: '<a class="btn btn-secondary" href="#/home">' + O.icon('house') + 'Back to home</a>' }) + '</div>';
      }
    };
  }
  function notFoundDef() {
    return { id: '404', area: 'public', title: 'Page not found', render: function () {
      return '<div class="container"><div class="card card-pad" style="margin:40px auto;max-width:640px">' + O.ui.empty({ icon: 'map-pinned', title: 'Page not found', text: 'The page you asked for does not exist.', action: '<a class="btn btn-primary" href="#/home">Go to home</a>' }) + '</div></div>';
    } };
  }

  function render() {
    var r = parse();
    var m = match(r.path);
    var def = m.def;
    /* Workspace screens open inside the current profile's own workspace shell
       (4 profiles: investor, agency, manager, admin — spec §1) */
    var WS = { investor: 1, agency: 1, manager: 1, admin: 1, casemanager: 1 }, pp = O.persona(), origArea = def.area;
    if (WS[def.area] && pp && O.shell.AREA_FOR_ROLE[pp.role] && O.shell.AREA_FOR_ROLE[pp.role] !== def.area) def = Object.assign({}, def, { area: O.shell.AREA_FOR_ROLE[pp.role] });
    current = { def: def, params: m.params, query: r.query, path: r.path };
    O.i18n.scope = (def.area === 'public') ? 'public' : 'app';
    if (O.charts) O.charts.disposeAll();
    var ctx = { params: m.params, query: r.query, state: O.store.get(), persona: O.persona(), def: def };
    /* A fresh view element per render, so delegated listeners from the
       previous screen are thrown away with it */
    var host = document.getElementById('app');
    var root = document.createElement('div');
    root.className = 'view';
    var guard = roleGuard(def, ctx);
    /* A Case Manager works on investor screens only for the active case (brief 2 §10.4) */
    if (!guard && pp && pp.role === 'casemanager' && origArea === 'investor' && !pp.activeCase) guard = '<div class="card card-pad" style="max-width:640px;margin:40px auto">' + O.ui.empty({ icon: 'briefcase-business', title: 'Select a case first', text: 'Choose the investor case you are working on. It stays active across every module until you change it.', action: '<a class="btn btn-primary" href="#/cm/cases">My cases</a>' }) + '</div>';
    var body = guard || def.render(ctx);
    root.innerHTML = O.shell.wrap(def, ctx, body);
    host.replaceChildren(root);
    document.title = (def.title ? def.title + ' · ' : '') + 'OSSC Single Window — Office of the Investment Board Nepal';
    if (!guard && def.mount) def.mount(ctx, root);
    O.shell.mount(def, ctx, root);
    if (!render.keepScroll) window.scrollTo(0, 0);
    render.keepScroll = false;
  }

  function roleGuard(def, ctx) {
    if (!def.roles || def.area === 'public') return null;
    var p = ctx.persona;
    if (p && (def.roles.indexOf(p.role) > -1 || (p.role === 'casemanager' && def.roles.indexOf('investor') > -1))) return null; /* Case Manager: assisted access to investor screens */
    var who = O.data.ROLE_LABELS || {};
    return '<div class="card card-pad" style="max-width:640px;margin:40px auto">' + O.ui.empty({
      icon: 'user-round-cog', title: 'This screen is for ' + def.roles.map(function (r) { return who[r] || r; }).join(' / '),
      text: p ? 'You are signed in as ' + p.name + ' (' + (who[p.role] || p.role) + '). Use the demo bar to switch persona.' : 'Please sign in, or use the demo bar to pick a persona.',
      action: '<button class="btn btn-primary" data-open-demobar>' + O.icon('users') + 'Choose persona</button>' }) + '</div>';
  }

  O.router = {
    render: render,
    current: function () { return current; },
    /* Re-render keeping the scroll position (after data changes) */
    refresh: function () { render.keepScroll = true; render(); }
  };
  O.go = function (path) { if (location.hash === '#' + path) render(); else location.hash = '#' + path; };

  /* Leaving a screen closes its dialogs (not a running integration simulation) */
  window.addEventListener('hashchange', function () { O.$$('.modal-backdrop').forEach(function (b) { if (!b.querySelector('.sim')) b.remove(); }); });
  window.addEventListener('hashchange', render);
  /* Changes from another window or browser: never wipe a form being filled in.
     While the user types or a dialog is open, offer a "Refresh" bar instead. */
  document.addEventListener('input', function (e) { var v = e.target.closest && e.target.closest('.view'); if (v) v.__dirty = true; });
  function editing() {
    if (O.$('.modal-backdrop')) return true;
    var a = document.activeElement;
    if (a && a.closest && a.closest('.view') && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
    var v = O.$('.view'); return !!(v && v.__dirty);
  }
  function remoteBar(show) {
    var b = O.$('.remote-bar');
    if (!show) { if (b) b.remove(); return; }
    if (b) return;
    b = document.createElement('div'); b.className = 'remote-bar';
    b.innerHTML = O.icon('refresh-cw', 'ic-sm') + '<span>New updates arrived from another window.</span><button class="btn btn-primary btn-sm" data-remote-refresh>Refresh</button><button class="btn-icon" data-remote-later title="Later">' + O.icon('x', 'ic-sm') + '</button>';
    document.body.appendChild(b);
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-remote-refresh]')) { remoteBar(false); O.router.refresh(); }
    else if (e.target.closest('[data-remote-later]')) remoteBar(false);
  });
  window.addEventListener('hashchange', function () { remoteBar(false); });
  O.store.subscribe(function (s, source) {
    if (!current) return;
    if (source === 'remote' && editing()) { remoteBar(true); return; }
    if (source === 'remote' || source === 'reset' || !current.def.keep) { remoteBar(false); O.router.refresh(); }
  });
})(window.OSSC);
