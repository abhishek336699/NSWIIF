/* =====================================================================
   NSWIIF demo — namespace and small helpers (classic script, no modules,
   so the demo opens from file:// with a double-click).
   ===================================================================== */
window.OSSC = window.OSSC || {};
(function (O) {
  'use strict';

  O.version = '0.1.0';

  /* Escape text for safe insertion into HTML strings */
  O.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* Vector icon (Lucide paths bundled in vendor/lucide/icons.js) */
  O.icon = function (name, cls) {
    var p = (window.OSSC_ICON_PATHS || {})[name];
    if (!p) { console.warn('[NSWIIF] missing icon', name); return ''; }
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  };

  O.$ = function (sel, root) { return (root || document).querySelector(sel); };
  O.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* Delegated events: O.on(root, 'click', '[data-x]', fn) */
  O.on = function (root, type, selector, fn) {
    root.addEventListener(type, function (e) {
      var el = e.target.closest(selector);
      if (el && root.contains(el)) fn(e, el);
    });
  };

  var seq = 0;
  O.uid = function (prefix) {
    seq += 1;
    return (prefix || 'id') + '-' + Date.now().toString(36).slice(-5) + seq.toString(36);
  };

  O.initials = function (name) {
    return String(name || '?').replace(/^(Mr|Ms|Mrs|Dr)\.?\s+/i, '').split(/\s+/).slice(0, 2)
      .map(function (w) { return w.charAt(0).toUpperCase(); }).join('');
  };

  O.debounce = function (fn, ms) {
    var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); };
  };

  O.clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  /* ---------- Formatting ---------- */
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  O.parseDate = function (iso) {
    if (iso instanceof Date) return iso;
    var p = String(iso).slice(0, 10).split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  };
  O.isoDate = function (d) {
    d = O.parseDate(d);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  O.fmt = {
    date: function (iso) {
      if (!iso) return '—';
      var d = O.parseDate(iso);
      return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
    },
    dateTime: function (iso) {
      if (!iso) return '—';
      var t = String(iso).length > 10 ? String(iso).slice(11, 16) : '';
      return O.fmt.date(iso) + (t ? ', ' + t : '');
    },
    num: function (n, dp) {
      if (n == null || isNaN(n)) return '—';
      return Number(n).toLocaleString('en-IN', { maximumFractionDigits: dp == null ? 0 : dp, minimumFractionDigits: dp || 0 });
    },
    /* NPR with Indian/Nepali digit grouping, e.g. NPR 12,50,000 */
    npr: function (n) { return 'NPR ' + O.fmt.num(n); },
    /* Short form: 7.2 bn, 45.0 cr, 12.5 lakh */
    nprShort: function (n) {
      if (n >= 1e9) return 'NPR ' + (n / 1e9).toFixed(n >= 1e10 ? 0 : 1) + ' bn';
      if (n >= 1e7) return 'NPR ' + (n / 1e7).toFixed(1) + ' cr';
      if (n >= 1e5) return 'NPR ' + (n / 1e5).toFixed(1) + ' lakh';
      return O.fmt.npr(n);
    },
    days: function (n) { return n + (Math.abs(n) === 1 ? ' working day' : ' working days'); },
    pct: function (n, dp) { return (n == null ? '—' : Number(n).toFixed(dp == null ? 0 : dp) + '%'); }
  };
})(window.OSSC);
