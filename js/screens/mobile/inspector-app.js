/* =====================================================================
   iPhone — Inspection app (journey C)
   M12-02 Today's inspections (list + map) · M12-03 Inspection detail
   M12-04 Checklist per agency (yes / no / N/A, comments, geo-tagged
          photos) — works offline · M12-05 Sign-off (two signature pads)
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc, ui = O.ui, E = function () { return O.engine; };

  var SITE = { Nuwakot: [85.15, 27.92], Chitwan: [84.43, 27.68], Kaski: [83.99, 28.21], Kathmandu: [85.32, 27.71], Rasuwa: [85.3, 28.1] };
  function offline() { return !!O.store.get().session.offline; }
  function bar() { return offline() ? '<div class="m-offline">' + icon('wifi-off', 'ic-sm') + ' Offline — everything is saved on this phone and syncs later</div>' : ''; }
  function tabs(a) { return O.m.tabbar(O.m.INSPECTOR_TABS, a); }
  function mine(s) { return s.inspections.filter(function (j) { return (j.kind === 'joint' || j.kind === 'single') && j.inspectorId === 'u-desk' && ['confirmed', 'in_progress', 'pending_sync', 'done', 'reported', 'proposed'].indexOf(j.status) > -1; }); }
  function joint(s, id) { var j = E().insp(s, id); return j && (j.kind === 'joint' || j.kind === 'single') ? j : mine(s)[0]; }
  function biz(s, id) { return s.businesses.find(function (b) { return b.id === id; }) || {}; }
  function guard(ctx) { if (!ctx.persona || ctx.persona.role !== 'agency') return O.m.nav('Inspection app', '#/app') + O.m.body('<div class="m-card">' + ui.empty({ icon: 'user-round-cog', title: 'For inspectors', text: 'Choose the Agency profile (Anjana K.C.) in the demo bar. Inspections assigned to the agency officer appear here.', action: '<button class="btn btn-primary" data-open-demobar>Choose persona</button>' }) + '</div>'); return null; }

  /* ---------- M12-02 Today's inspections ---------- */
  O.screen({
    id: 'M12-02', route: '/M12-02', area: 'mobile', title: "Today's inspections", lightStatus: true,
    render: function (ctx) {
      var g = guard(ctx); if (g) return g;
      var s = ctx.state, list = mine(s), pend = list.filter(function (j) { return j.status === 'pending_sync'; }).length;
      return O.m.header("Today's inspections", ctx.persona.name + ' · ' + esc(O.agency(ctx.persona.agency).short) + ' · ' + O.fmt.date(s.meta.today), '<button class="mh-btn" data-net title="' + (offline() ? 'Go online' : 'Go offline') + '">' + icon(offline() ? 'wifi-off' : 'wifi') + '</button>') + bar() +
        O.m.body((pend ? '<div class="m-card" style="border-left:4px solid var(--purple)"><b>' + icon('refresh-cw', 'ic-sm') + ' ' + pend + ' inspection(s) waiting to sync</b>' + (offline() ? '<div class="text-sm text-2">Go online to send them.</div>' : '<button class="btn btn-primary btn-sm btn-block mt-2" data-sync>Sync now</button>') + '</div>' : '') +
          '<div class="m-card p-0" style="overflow:hidden"><div id="insp-map" style="height:170px"></div><div class="row row-between" style="padding:10px 14px"><span class="text-sm">' + icon('map-pin', 'ic-sm') + ' ' + list.length + ' site(s)</span><button class="btn btn-secondary btn-sm" data-dir>' + icon('navigation', 'ic-sm') + 'Directions</button></div></div>' +
          (list.length ? '<div class="m-list">' + list.map(function (j) {
            var st = { proposed: ['Awaiting investor', 'warn'], confirmed: ['Confirmed', 'ok'], pending_sync: ['To sync', 'purple'], done: ['Done', 'ok'], reported: ['Reported', 'ok'] }[j.status];
            return '<a href="#/M12-03/' + j.id + '"><span class="insp-time">' + esc(j.time) + '<small>' + O.fmt.date(j.date).slice(0, 6) + '</small></span><span class="grow"><b style="display:block">' + esc(biz(s, j.businessId).name) + '</b><span class="text-xs text-muted">' + esc(j.site) + '</span><div class="row gap-2 mt-2">' + ui.chip(st[0], st[1]) + '<span class="chip chip-outline">' + j.agencies.length + ' agencies</span></div></span>' + icon('chevron-right') + '</a>';
          }).join('') + '</div>' : '<div class="m-card">' + ui.empty({ icon: 'calendar-check', title: 'No inspections today', text: 'Joint inspections confirmed by investors appear here.' }) + '</div>')) + tabs('home');
    },
    mount: function (ctx, root) {
      var el = O.$('#insp-map', root);
      if (el) O.charts.make(el, { geo: { map: 'nepal', roam: false, itemStyle: { areaColor: '#e6eefa', borderColor: '#fff' }, emphasis: { disabled: true }, label: { show: false } },
        series: [{ type: 'effectScatter', coordinateSystem: 'geo', symbolSize: 12, itemStyle: { color: '#c62828' }, data: mine(ctx.state).map(function (j) { var d = ((biz(ctx.state, j.businessId).location) || {}).district; return { name: biz(ctx.state, j.businessId).name, value: SITE[d] || [85.3, 27.7] }; }) }] });
      wireCommon(ctx, root);
    }
  });

  function wireCommon(ctx, root) {
    O.on(root, 'click', '[data-net]', function () { O.store.update(function (s) { s.session.offline = !s.session.offline; }); });
    O.on(root, 'click', '[data-sync]', function () {
      O.simulate({ system: 'agency', title: 'Syncing', subtitle: 'Inspection app → NSWIIF', steps: ['Uploading checklists and photos…', 'Generating the report…'], result: 'Synced — report shared with the investor' }).then(function () {
        O.store.update(function (s) { s.inspections.forEach(function (j) { if (j.status === 'pending_sync') E().syncInspection(s, j); }); }, { action: 'Inspection app synced' });
      });
    });
    O.on(root, 'click', '[data-dir]', function () { ui.toast('Directions', 'Opening the phone\'s maps app (demo).', 'info'); });
  }

  /* ---------- M12-03 Inspection detail ---------- */
  O.screen({
    id: 'M12-03', route: '/M12-03/:id', area: 'mobile', title: 'Inspection detail',
    render: function (ctx) {
      var g = guard(ctx); if (g) return g;
      var s = ctx.state, j = joint(s, ctx.params.id);
      if (!j) return O.m.nav('Inspection', '#/M12-02') + O.m.body(ui.empty({ icon: 'clipboard-x', title: 'No inspection assigned', text: 'Play journey C first: the investor confirms the joint inspection, then it appears here.' }));
      var b = biz(s, j.businessId);
      var done = Object.keys(j.checklist).reduce(function (n, a) { return n + j.checklist[a].filter(function (x) { return x.ans; }).length; }, 0), total = Object.keys(j.checklist).reduce(function (n, a) { return n + j.checklist[a].length; }, 0);
      return O.m.nav(j.id, '#/M12-02') + bar() + O.m.body(
        '<div class="m-card"><span class="text-xs text-muted">' + O.fmt.date(j.date) + ' · ' + j.time + '</span><h3 style="margin:4px 0">' + esc(b.name) + '</h3><div class="text-sm text-2">' + icon('map-pin', 'ic-sm') + ' ' + esc(j.site) + '</div><div class="text-sm text-2">' + icon('factory', 'ic-sm') + ' ' + esc(b.activity) + '</div></div>' +
        '<div class="m-section-title">Previous findings</div><div class="m-card text-sm">' + icon('history', 'ic-sm') + ' Last visit (DoLOS, 12 Jun 2026): helmets not worn in the tunnel adit — corrected and verified on 30 Jun 2026.</div>' +
        '<div class="m-section-title">Checklists (' + done + '/' + total + ')</div><div class="m-list">' + j.agencies.map(function (a) {
          var n = j.checklist[a].filter(function (x) { return x.ans; }).length;
          return '<a href="#/M12-04/' + j.id + '?ag=' + a + '"><span class="grow"><b>' + esc(O.agency(a).name) + '</b><br><span class="text-xs text-muted">' + n + ' of ' + j.checklist[a].length + ' answered</span></span>' + (n === j.checklist[a].length ? icon('circle-check') : icon('chevron-right')) + '</a>';
        }).join('') + '</div>' +
        '<div class="m-section-title">Photos (' + j.photos.length + ')</div>' +
        (['reported', 'done', 'pending_sync'].indexOf(j.status) > -1 ? '<div class="m-card">' + ui.alert('ok', 'Signed off', j.status === 'pending_sync' ? 'Saved on this phone — sync when online.' : 'Report generated and shared.') + '</div>' :
          '<a class="btn btn-primary btn-block btn-lg" href="#/M12-05/' + j.id + '"' + (done < total ? ' style="opacity:.6"' : '') + '>' + icon('signature') + 'Sign off</a>' + (done < total ? '<p class="text-xs text-muted text-center mt-2">Answer all items before signing off.</p>' : ''))
      ) + tabs('home');
    }
  });

  /* ---------- M12-04 Checklist ---------- */
  O.screen({
    id: 'M12-04', route: '/M12-04/:id', area: 'mobile', title: 'Checklist', keep: true,
    render: function (ctx) {
      var g = guard(ctx); if (g) return g;
      var s = ctx.state, j = joint(s, ctx.params.id);
      if (!j) return O.m.nav('Checklist', '#/M12-02') + O.m.body(ui.empty({ icon: 'clipboard-x', title: 'No inspection assigned', text: 'Play journey C first.' }));
      var ag = ctx.query.ag || j.agencies[0];
      return O.m.nav('Checklist', '#/M12-03/' + j.id, '<button class="link-btn" data-net>' + icon(offline() ? 'wifi-off' : 'wifi') + '</button>') + bar() + O.m.body(
        '<div class="seg" style="grid-template-columns:repeat(' + j.agencies.length + ',1fr)">' + j.agencies.map(function (a) { return '<a href="#/M12-04/' + j.id + '?ag=' + a + '" class="' + (a === ag ? 'on' : '') + '">' + esc(O.agency(a).short) + '</a>'; }).join('') + '</div>' +
        '<div class="col gap-2 mt-2">' + j.checklist[ag].map(function (it, i) {
          return '<div class="m-card chk"><b class="text-sm">' + (i + 1) + '. ' + esc(it.q) + '</b><div class="tri">' + [['yes', 'Yes'], ['no', 'No'], ['na', 'N/A']].map(function (o) { return '<button data-ans="' + i + ':' + o[0] + '" class="' + (it.ans === o[0] ? 'on ' + o[0] : '') + '">' + o[1] + '</button>'; }).join('') + '</div>' +
            (it.ans === 'no' ? '<input class="input mt-2" data-cmt="' + i + '" placeholder="What did you see?" value="' + esc(it.comment) + '">' : '') + '</div>';
        }).join('') + '</div>' +
        '<button class="btn btn-secondary btn-block mt-2" data-photo>' + icon('camera') + 'Take a geo-tagged photo</button>' +
        '<div class="photo-grid sm mt-2">' + j.photos.map(function (p) { return '<figure class="photo" style="--h:' + p.hue + '"><span>' + icon('image') + '</span><figcaption>' + esc(p.caption) + '<br>' + p.lat + ', ' + p.lng + '</figcaption></figure>'; }).join('') + '</div>' +
        '<button class="link-btn text-sm mt-2" data-fillall>' + icon('wand-sparkles', 'ic-sm') + 'Fill demo answers</button>'
      ) + tabs('home');
    },
    mount: function (ctx, root) {
      var id = (joint(O.store.get(), ctx.params.id) || {}).id; if (!id) return;
      var ag = ctx.query.ag || E().insp(O.store.get(), id).agencies[0];
      wireCommon(ctx, root);
      O.on(root, 'click', '[data-ans]', function (e, el) { var p = el.getAttribute('data-ans').split(':'); O.store.update(function (s) { E().insp(s, id).checklist[ag][+p[0]].ans = p[1]; }); O.router.refresh(); });
      O.$$('[data-cmt]', root).forEach(function (el) { el.addEventListener('change', function () { O.store.update(function (s) { E().insp(s, id).checklist[ag][+el.getAttribute('data-cmt')].comment = el.value; }); }); });
      O.on(root, 'click', '[data-photo]', function () {
        O.simulate({ system: 'agency', title: 'Camera', subtitle: 'Photo with GPS location and time', steps: ['Capturing photo…', 'Adding GPS location and time stamp…'], result: offline() ? 'Saved on the phone (offline)' : 'Photo saved' }).then(function () {
          var caps = ['Tunnel adit — PPE check', 'First-aid station', 'Muck disposal site', 'Headworks progress'];
          O.store.update(function (s) { var j = E().insp(s, id); E().addPhoto(s, j, caps[j.photos.length % caps.length]); }); O.router.refresh();
        });
      });
      O.on(root, 'click', '[data-fillall]', function () {
        O.store.update(function (s) { var j = E().insp(s, id); Object.keys(j.checklist).forEach(function (a) { j.checklist[a].forEach(function (it, i) { it.ans = (a === 'DOLOS' && i === 2) || (a === 'MOFE' && i === 1) ? 'no' : 'yes'; if (it.ans === 'no') it.comment = a === 'DOLOS' ? 'Accident register not updated since September' : 'Muck dumped 200 m outside the approved site'; }); }); if (j.photos.length < 2) { E().addPhoto(s, j, 'Tunnel adit — PPE check'); E().addPhoto(s, j, 'Muck disposal site'); } });
        O.router.refresh();
      });
    }
  });

  /* ---------- M12-05 Sign-off ---------- */
  O.screen({
    id: 'M12-05', route: '/M12-05/:id', area: 'mobile', title: 'Sign-off', keep: true,
    render: function (ctx) {
      var g = guard(ctx); if (g) return g;
      var s = ctx.state, j = joint(s, ctx.params.id);
      if (!j) return O.m.nav('Sign-off', '#/M12-02') + O.m.body(ui.empty({ icon: 'clipboard-x', title: 'No inspection assigned', text: 'Play journey C first.' }));
      var no = Object.keys(j.checklist).reduce(function (n, a) { return n + j.checklist[a].filter(function (x) { return x.ans === 'no'; }).length; }, 0);
      return O.m.nav('Sign-off', '#/M12-03/' + j.id) + bar() + O.m.body(
        '<div class="m-card text-sm">' + (no ? icon('triangle-alert', 'ic-sm') + ' <b>' + no + ' item(s) not met</b> — they will appear as corrective actions in the report.' : icon('circle-check', 'ic-sm') + ' All items met.') + '</div>' +
        '<div class="m-section-title">Inspector — ' + esc(ctx.persona.name) + '</div><canvas class="sigpad" data-sig="inspector" width="340" height="120"></canvas>' +
        '<div class="m-section-title">Unit representative</div><canvas class="sigpad" data-sig="rep" width="340" height="120"></canvas>' +
        '<div class="row row-between mt-2"><button class="link-btn text-sm" data-clear>Clear</button><button class="link-btn text-sm" data-demo-sign>' + icon('wand-sparkles', 'ic-sm') + 'Demo signatures</button></div>' +
        '<button class="btn btn-primary btn-block btn-lg mt-4" data-submit>' + icon('send') + (offline() ? 'Sign off and save on phone' : 'Sign off and send') + '</button>'
      ) + tabs('home');
    },
    mount: function (ctx, root) {
      var id = (joint(O.store.get(), ctx.params.id) || {}).id; if (!id) return;
      var drawn = {};
      O.$$('[data-sig]', root).forEach(function (cv) {
        var c = cv.getContext('2d'), down = false; c.lineWidth = 2.2; c.lineCap = 'round'; c.strokeStyle = '#0b2d5c';
        function pt(e) { var r = cv.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return [(t.clientX - r.left) * cv.width / r.width, (t.clientY - r.top) * cv.height / r.height]; }
        cv.addEventListener('pointerdown', function (e) { down = true; var p = pt(e); c.beginPath(); c.moveTo(p[0], p[1]); drawn[cv.getAttribute('data-sig')] = true; });
        cv.addEventListener('pointermove', function (e) { if (!down) return; var p = pt(e); c.lineTo(p[0], p[1]); c.stroke(); });
        window.addEventListener('pointerup', function () { down = false; });
      });
      function demo(cv, seed) { var c = cv.getContext('2d'); c.beginPath(); c.moveTo(20, 80); for (var x = 20; x < 300; x += 6) c.lineTo(x, 70 + Math.sin(x / (14 + seed)) * 22 + Math.cos(x / 9) * 8); c.stroke(); drawn[cv.getAttribute('data-sig')] = true; }
      O.on(root, 'click', '[data-demo-sign]', function () { O.$$('[data-sig]', root).forEach(function (cv, i) { demo(cv, i * 5); }); });
      O.on(root, 'click', '[data-clear]', function () { O.$$('[data-sig]', root).forEach(function (cv) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); }); drawn = {}; });
      O.on(root, 'click', '[data-submit]', function () {
        if (!drawn.inspector || !drawn.rep) { ui.toast('Both signatures needed', 'The inspector and the unit representative must sign.', 'warn'); return; }
        var sig = {}; O.$$('[data-sig]', root).forEach(function (cv) { sig[cv.getAttribute('data-sig')] = cv.toDataURL('image/png'); });
        var off = offline();
        O.simulate(off ? { system: 'agency', title: 'Saving on the phone', subtitle: 'No network', steps: ['Encrypting checklist and photos…', 'Saved — will sync when online'], result: 'Saved offline' }
          : { system: 'agency', title: 'Sending to the NSWIIF', steps: ['Uploading checklists, photos and signatures…', 'Generating the report…'], result: 'Report shared with the investor' }).then(function () {
          O.store.update(function (s) { var j = E().insp(s, id); j.signatures = sig; E().submitInspection(s, j, off); }, { action: 'Inspection signed off', target: id });
          O.go('/M12-02');
        });
      });
    }
  });
})(window.OSSC);
