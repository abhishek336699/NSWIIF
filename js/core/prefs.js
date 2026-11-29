/* =====================================================================
   Preferences: font size (A− / A / A+), language (public pages only),
   Bikram Sambat dates.
   ===================================================================== */
(function (O) {
  'use strict';

  function lsGet(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }

  /* ---------- Font size ---------- */
  O.fontsize = {
    get: function () { return lsGet('ossc-fontsize', 'md'); },
    set: function (v) { lsSet('ossc-fontsize', v); O.fontsize.apply(); if (O.charts) setTimeout(O.charts.resizeAll, 50); },
    apply: function () {
      var v = O.fontsize.get();
      if (v === 'md') document.documentElement.removeAttribute('data-fontsize');
      else document.documentElement.setAttribute('data-fontsize', v);
    },
    control: function () {
      var v = O.fontsize.get();
      return '<span class="fontsize-ctl" title="Text size">' +
        '<button data-fontsize="sm" class="' + (v === 'sm' ? 'active' : '') + '" title="Smaller text">A−</button>' +
        '<button data-fontsize="md" class="' + (v === 'md' ? 'active' : '') + '" title="Normal text">A</button>' +
        '<button data-fontsize="lg" class="' + (v === 'lg' ? 'active' : '') + '" title="Larger text">A+</button></span>';
    }
  };
  O.fontsize.apply();

  /* ---------- Language (English ↔ Nepali, public pages only) ---------- */
  O.i18n = {
    scope: 'public', // set by the router: only 'public' pages translate
    get: function () { return lsGet('ossc-lang', 'en'); },
    set: function (v) { lsSet('ossc-lang', v); if (O.router) O.router.render(); },
    active: function () { return O.i18n.scope === 'public' && O.i18n.get() === 'ne'; },
    control: function () {
      var v = O.i18n.get();
      return '<span class="lang-switch" title="Language">' +
        '<button data-lang="en" class="' + (v === 'en' ? 'active' : '') + '">ENG</button>' +
        '<button data-lang="ne" class="' + (v === 'ne' ? 'active' : '') + '">नेपाली</button></span>';
    }
  };
  /* t('key', 'English text') → Nepali when active and available */
  O.t = function (key, en) {
    if (O.i18n.active()) {
      var dict = window.OSSC_NE || {};
      if (dict[key]) return dict[key];
    }
    return en;
  };

  /* ---------- Bikram Sambat date ---------- */
  O.fmt.bs = function (iso, lang) {
    try {
      if (!window.NepaliDate) return '';
      var nd = new window.NepaliDate(O.parseDate(iso));
      return nd.format('D MMMM YYYY', lang === 'ne' ? 'np' : 'en');
    } catch (e) { return ''; }
  };
})(window.OSSC);
