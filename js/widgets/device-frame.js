/* =====================================================================
   Device pages (mobile.html / tablet.html): the app renders inside a
   CSS-drawn iPhone or iPad frame, centred on a white page and scaled
   to fit any screen. Replaces the web shell for these pages.
   ===================================================================== */
(function (O) {
  'use strict';
  var icon = O.icon, esc = O.esc;

  O.DEVICE = document.body.getAttribute('data-device'); // 'mobile' | 'tablet'
  var phone = O.DEVICE === 'mobile';
  var portrait = false;

  function clock() { var d = new Date(); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); }

  function statusBar(light) {
    return '<div class="statusbar' + (light ? ' light' : '') + '"><span>' + clock() + '</span><span class="sb-right">' +
      icon('signal') + icon('wifi') + icon('battery-full') + '</span></div>';
  }

  O.shell.wrap = function (def, ctx, body) {
    var frame = phone
      ? '<div class="iphone"><div class="island"></div><div class="screen">' + statusBar(def.lightStatus) + '<div class="mapp m-screen-enter">' + body + '</div><div class="home-ind"></div></div></div>'
      : '<div class="ipad' + (portrait ? ' portrait' : '') + '"><span class="camera"></span><div class="screen">' + statusBar(def.lightStatus) + '<div class="mapp m-screen-enter">' + body + '</div><div class="home-ind"></div></div></div>';
    return '<div class="device-stage"><div class="device-scale" id="device-scale">' + frame + '</div></div>' +
      '<div class="device-tools">' +
        (phone ? '' : '<button class="btn btn-secondary btn-sm" data-rotate>' + icon('rotate-cw', 'ic-sm') + 'Rotate</button>') +
        '<a class="btn btn-secondary btn-sm" href="index.html#/home">' + icon('monitor', 'ic-sm') + 'Web portal</a></div>' +
      '<div class="device-caption">' + (phone ? 'iPhone app view' : 'iPad app view') + ' · ' + esc(def.title || '') + (def.id && /^M\d/.test(def.id) ? ' (' + def.id + ')' : '') + ' · Demonstration prototype</div>';
  };

  function fit() {
    var el = document.getElementById('device-scale');
    if (!el) return;
    var dev = el.firstElementChild;
    var w = dev.offsetWidth + 40, h = dev.offsetHeight + 90;
    var s = Math.min(window.innerWidth / w, window.innerHeight / h, 1);
    el.style.transform = 'scale(' + s.toFixed(3) + ')';
  }

  O.shell.mount = function (def, ctx, root) {
    fit();
    var rb = O.$('[data-rotate]', root);
    if (rb) rb.addEventListener('click', function () { portrait = !portrait; O.router.refresh(); });
    if (O.demobar) O.demobar.ensure();
  };
  window.addEventListener('resize', O.debounce(fit, 60));

  /* ---------- Helpers for native-style app screens ---------- */
  O.m = {
    /* Large blue header (app home screens) */
    header: function (title, sub, right) {
      return '<div class="mapp-header"><div class="mh-row"><span class="mh-sub">' + esc(sub || '') + '</span>' + (right || '') + '</div><h2>' + esc(title) + '</h2></div>';
    },
    /* Navigation bar with back button (inner screens) */
    nav: function (title, backHref, right) {
      return '<div class="mapp-nav">' + (backHref ? '<a class="back" href="' + backHref + '">' + icon('chevron-left') + 'Back</a>' : '<span style="width:60px"></span>') +
        '<span class="title">' + esc(title) + '</span><span style="width:60px;text-align:right">' + (right || '') + '</span></div>';
    },
    body: function (html) { return '<div class="mapp-body">' + html + '</div>'; },
    /* Bottom tab bar. tabs: [{href, icon, label, badge}] */
    tabbar: function (tabs, active) {
      return '<nav class="mapp-tabbar">' + tabs.map(function (t) {
        return '<a href="' + t.href + '" class="' + (t.key === active ? 'active' : '') + '">' + icon(t.icon) + (t.badge ? '<span class="badge-count">' + t.badge + '</span>' : '') + '<span>' + esc(t.label) + '</span></a>';
      }).join('') + '</nav>';
    }
  };
})(window.OSSC);
